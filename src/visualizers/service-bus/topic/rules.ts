import { createQueue, enqueue, takeLock, type Queue } from "../queue";
import { createConsumer, dispatch, release, type Consumer } from "../consumer";
import type { Moment, Rules, Sim } from "../../../engine";
import { PRODUCER } from "../rules";
import {
  matches,
  type Filter,
  type Filterable,
  type Properties,
} from "./filters";
import { parseSql } from "./sql";

export const TOPIC = "topic";
const SUBSCRIPTION_PREFIX = "subscription:";
export const subscriptionName = (id: string) =>
  id.replace(SUBSCRIPTION_PREFIX, "");
const TRAVEL_MS = 1000;
const PROCESSING_MS = 1500;
const LOCK_MS = 8000;
export const consumerId = (subscription: string) => `consumer:${subscription}`;
export type Task = { consumerId: string };
/** So they fit on screen. Service Bus allows 2,000. */
export const MAX_SUBSCRIPTIONS = 4;
export const MAX_NAME_LENGTH = 50;
export const MAX_SQL_LENGTH = 1024;

export type Action =
  | { type: "publish"; subject: string; properties: Properties }
  | { type: "addSubscription"; name: string; filter: Filter }
  | { type: "toggleConsumer"; subscriptionId: string };

export interface Subscription {
  id: string;
  name: string;
  filter: Filter;
  /** A Subscription holds its copies just as a Queue does. */
  queue: Queue;
  /** Each has one Consumer, which the viewer can pause to let its copies gather. */
  consumer: Consumer;
  paused: boolean;
  /** The Messages its Consumer has completed, oldest first. */
  completed: string[];
}

export interface PublishedMessage extends Filterable {
  sequenceNumber: number;
  /** When the Topic accepted it. */
  enqueuedAt: Moment;
}

export interface State {
  subscriptions: Subscription[];
  /** The properties of each Message the Topic has accepted, by id. */
  published: Record<string, PublishedMessage>;
  /** What each published Message will carry, until the Topic accepts it. */
  sending: Record<string, { subject: string; properties: Properties }>;
}

/** What differs between the starting points of Runs. */
export interface TopicSetup {
  subscriptions: { name: string; filter: Filter }[];
}

function createSubscription(name: string, filter: Filter): Subscription {
  const id = `${SUBSCRIPTION_PREFIX}${name}`;
  return {
    id,
    name,
    filter,
    queue: createQueue(id),
    consumer: createConsumer(consumerId(id)),
    paused: false,
    completed: [],
  };
}

function correlationRefusal({
  subject,
  properties = {},
}: Filter & { type: "correlation" }): string | undefined {
  const conditions = Object.entries(properties);
  if (subject === undefined && conditions.length === 0)
    return "A correlation filter needs at least one condition.";
  if (conditions.some(([name]) => name === ""))
    return "Say which property the value belongs to.";
  if (conditions.some(([, value]) => value === ""))
    return "Say what the property must equal.";
}

/** Why this Subscription cannot be created, in words for the viewer, or nothing if it can. */
export function refusal(
  subscriptions: Subscription[],
  name: string,
  filter: Filter
): string | undefined {
  if (subscriptions.length >= MAX_SUBSCRIPTIONS)
    return `There can be at most ${MAX_SUBSCRIPTIONS} subscriptions here.`;
  if (name === "") return "A subscription needs a name.";
  if (name.length > MAX_NAME_LENGTH)
    return `A name has at most ${MAX_NAME_LENGTH} characters.`;
  if (subscriptions.some((s) => s.name.toLowerCase() === name.toLowerCase()))
    return `${name} already exists.`;
  if (filter.type === "correlation") return correlationRefusal(filter);
  if (filter.type !== "sql") return;
  if (filter.expression.length > MAX_SQL_LENGTH)
    return `A SQL filter has at most ${MAX_SQL_LENGTH} characters.`;
  try {
    parseSql(filter.expression);
  } catch (error) {
    return `Filter not understood: ${(error as Error).message}.`;
  }
}

function deliver(subscription: Subscription, sim: Sim<Task>) {
  if (subscription.paused) return;
  dispatch(
    subscription.queue,
    [subscription.consumer],
    sim,
    TRAVEL_MS,
    LOCK_MS
  );
}

const behaviour: Omit<Rules<State, Action, Task>, "setup"> = {
  act(state, action, sim) {
    if (action.type === "toggleConsumer") {
      const subscription = state.subscriptions.find(
        (s) => s.id === action.subscriptionId
      );
      if (!subscription) return;
      subscription.paused = !subscription.paused;
      sim.record({
        kind: subscription.paused ? "consumerPaused" : "consumerResumed",
        actorId: subscription.consumer.id,
      });
      deliver(subscription, sim);
      return;
    }
    if (action.type === "addSubscription") {
      if (refusal(state.subscriptions, action.name, action.filter)) return;
      const subscription = createSubscription(action.name, action.filter);
      state.subscriptions.push(subscription);
      sim.record({ kind: "subscriptionAdded", actorId: subscription.id });
      return;
    }
    const message = { id: sim.nextId("msg"), body: action.subject };
    state.sending[message.id] = {
      subject: action.subject,
      properties: action.properties,
    };
    sim.record({ kind: "published", actorId: PRODUCER, messageId: message.id });
    sim.send(message, PRODUCER, TOPIC, TRAVEL_MS);
  },

  arrive(state, { message, to }, sim) {
    const messageId = message.id;
    const receiver = state.subscriptions.find((s) => s.consumer.id === to);
    if (receiver) {
      receiver.consumer.message = message;
      sim.record({ kind: "received", actorId: to, messageId });
      sim.after(PROCESSING_MS, { consumerId: to });
      return;
    }
    if (to !== TOPIC) {
      const subscription = state.subscriptions.find((s) => s.id === to)!;
      enqueue(subscription.queue, message);
      sim.record({ kind: "enqueued", actorId: to, messageId });
      deliver(subscription, sim);
      return;
    }
    const published: PublishedMessage = {
      messageId,
      ...state.sending[messageId]!,
      contentType: "application/json",
      sequenceNumber: Object.keys(state.published).length + 1,
      enqueuedAt: sim.now,
    };
    state.published[messageId] = published;
    delete state.sending[messageId];

    let copies = 0;
    for (const { id, filter } of state.subscriptions) {
      const matched = matches(filter, published);
      sim.record({
        kind: matched ? "matched" : "filteredOut",
        actorId: id,
        messageId,
      });
      if (!matched) continue;
      copies++;
      sim.send(message, TOPIC, id, TRAVEL_MS);
    }
    if (copies === 0)
      sim.record({ kind: "discarded", actorId: TOPIC, messageId });
  },

  wake(state, task, sim) {
    const subscription = state.subscriptions.find(
      (s) => s.consumer.id === task.consumerId
    )!;
    const { consumer, queue } = subscription;
    const message = takeLock(queue, consumer.lockToken!);
    if (message) {
      subscription.completed.push(message.id);
      sim.record({
        kind: "processed",
        actorId: consumer.id,
        messageId: message.id,
      });
    }
    release(consumer, sim.now);
    deliver(subscription, sim);
  },
};

export function topicRulesFor({
  subscriptions,
}: TopicSetup): Rules<State, Action, Task> {
  return {
    ...behaviour,
    setup: () => ({
      subscriptions: subscriptions.map((s) =>
        createSubscription(s.name, s.filter)
      ),
      published: {},
      sending: {},
    }),
  };
}
