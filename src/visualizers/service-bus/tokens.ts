// Every Message drawn on the Queue's diagram, one token each, so that it can be followed from place to place.
import type { Replay } from "../../engine";
import {
  COMPLETED_AT,
  CONSUMER_BOX,
  DEAD_LETTER_AT,
  position,
  type Point,
} from "./layout";
import { actorName } from "./names";
import type { State } from "./rules";
import { LOCK_MS } from "./rules";
import { slots } from "./slots";
import { travellingDots, type Scene } from "./travel";

export type Phase = "moving" | "waiting" | "locked" | "completed" | "dead";

export interface Token extends Point {
  key: string;
  text: string;
  label: string;
  phase: Phase;
  /** The fraction of its lock still to run. */
  lock?: number;
  /** Set once it has been delivered more than once. */
  deliveries?: number;
}

const COMPLETED_SHOWN = 5;
/** Between rows of waiting Messages. */
const ROW = 42;

interface Held {
  items: { id: string }[];
  at: Point;
  perRow: number;
  rows?: number;
  phase: Phase;
  label: (id: string) => string;
  moreLabel: (count: number) => string;
}

/** The Messages a box holds, with those that do not fit counted. */
export function heldTokens(
  key: string,
  { items, at, perRow, rows = 1, phase, label, moreLabel }: Held
): Token[] {
  const placed = slots(items, perRow, rows, ROW);
  const tokens = placed.shown.map(({ item, x, y }) => ({
    key: item.id,
    x: at.x + x,
    y: at.y + y,
    text: item.id,
    label: label(item.id),
    phase,
  }));
  if (placed.hidden > 0) {
    tokens.push({
      key: `more ${key}`,
      x: at.x + placed.more.x,
      y: at.y + placed.more.y,
      text: `+${placed.hidden}`,
      label: moreLabel(placed.hidden),
      phase,
    });
  }
  return tokens;
}

/** A Message can be in two places, such as with a slow Consumer and redelivered to another. Keys stay apart. */
export function uniqueKeys(tokens: Token[]): Token[] {
  const seen = new Map<string, number>();
  return tokens.map((token) => {
    const times = seen.get(token.key) ?? 0;
    seen.set(token.key, times + 1);
    return times === 0 ? token : { ...token, key: `${token.key}~${times}` };
  });
}

export function queueTokens(
  { state, inFlight, events, moment }: Replay<State>,
  scene: Scene
): Token[] {
  const { queue, consumers } = state;
  const ids = consumers.map((c) => c.id);
  const locks = new Map(queue.locked.map((lock) => [lock.message.id, lock]));
  const lockOf = (id: string, holder: string) => {
    const lock = locks.get(id);
    if (lock?.holder !== holder) return {};
    const { deliveryCount } = lock.message;
    return {
      lock: Math.max(0, lock.expiresAt - moment) / LOCK_MS,
      ...(deliveryCount > 1 && { deliveries: deliveryCount }),
    };
  };

  // Those the Queue holds the lock for come first, so that they keep the Message's own key.
  const processing = consumers
    .flatMap(({ id, message }): Token[] => {
      if (!message) return [];
      const at = position(id, ids);
      return [
        {
          key: message.id,
          x: at.x - CONSUMER_BOX.width / 2 + 38,
          y: at.y,
          text: message.id,
          label: `${actorName(id)} is processing ${message.id}`,
          phase: "locked",
          ...lockOf(message.id, id),
        },
      ];
    })
    .sort(
      (a, b) => Number(a.lock === undefined) - Number(b.lock === undefined)
    );

  // A Message can be on its way to a Consumer that has since been removed.
  const flying = inFlight.filter(
    ({ to }) => to === queue.id || ids.includes(to)
  );
  const moving = travellingDots(flying, moment, scene).map(
    ({ key, x, y, text, label }) => {
      const [id, , to] = key.split(" ");
      return key.startsWith("more ")
        ? { key, x, y, text, label, phase: "moving" as const }
        : {
            key: id!,
            x,
            y,
            text,
            label,
            phase: "moving" as const,
            ...lockOf(id!, to!),
          };
    }
  );

  const queueAt = position(queue.id, ids);
  const waiting = heldTokens("waiting", {
    items: queue.waiting,
    at: { x: queueAt.x, y: queueAt.y - ROW },
    perRow: 5,
    rows: 3,
    phase: "waiting",
    label: (id) => `${id} waiting in ${actorName(queue.id)}`,
    moreLabel: (count) =>
      `${count} more messages waiting in ${actorName(queue.id)}`,
  }).map((token) => {
    const count =
      queue.waiting.find((m) => m.id === token.key)?.deliveryCount ?? 0;
    return count > 0 ? { ...token, deliveries: count } : token;
  });

  const dead = heldTokens("dead", {
    items: queue.deadLetters,
    at: { x: DEAD_LETTER_AT.x, y: DEAD_LETTER_AT.y + 16 },
    perRow: 5,
    phase: "dead",
    label: (id) => `${id} in the dead-letter queue`,
    moreLabel: (count) => `${count} more messages in the dead-letter queue`,
  });

  // The newest few, oldest first.
  const done = events
    .filter((event) => event.kind === "processed")
    .slice(-COMPLETED_SHOWN);
  const completed = slots(done, COMPLETED_SHOWN, 1).shown.map(
    ({ item, x, y }) => ({
      key: item.messageId!,
      x: COMPLETED_AT.x + x,
      y: COMPLETED_AT.y + y,
      text: item.messageId!,
      label: `${item.messageId} completed`,
      phase: "completed" as const,
    })
  );

  return uniqueKeys([
    ...processing,
    ...moving,
    ...waiting,
    ...dead,
    ...completed,
  ]);
}
