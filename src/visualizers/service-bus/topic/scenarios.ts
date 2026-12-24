import type { Guide, Scenario, Term } from "../guide";
import type { TopicSetup } from "./rules";

const PRODUCER: Term = { term: "Producer", concept: "message sender" };
const TOPIC: Term = { term: "Topic", concept: "publish-subscribe channel" };
const SUBSCRIPTION: Term = {
  term: "Subscription",
  concept: "one subscriber's own stream of the messages",
};
const FILTER: Term = {
  term: "Filter",
  concept: "content-based selection, on properties only",
};

const SIMPLIFICATION =
  "Each subscription here has one consumer, which completes every message it receives and can only be paused. In " +
  "Service Bus a subscription is consumed like a queue, with any number of consumers, locks and a dead-letter queue. " +
  "Each subscription has one filter. In Service Bus it has rules, and a new one starts with a rule named $Default " +
  "that matches everything, which you remove to narrow it. Rule actions are left out. " +
  "SQL filters support comparisons, AND, OR, NOT, parentheses, IS NULL, IN, LIKE, EXISTS and three system properties. " +
  "Where the documentation is silent we chose: text is case-sensitive, text never compares with numbers, NOT binds " +
  "tighter than AND, then OR, and correlation property names ignore case. " +
  "A value typed as digits is sent as a number, and true or false as a boolean. " +
  "There can be at most four subscriptions. Travel times are made up.";

export const topicSandbox: Guide<TopicSetup> = {
  id: "topic",
  name: "Topic sandbox",
  title: "Topic sandbox",
  setup: { subscriptions: [{ name: "all", filter: { type: "true" } }] },
  explanation:
    "Create subscriptions with filters, then publish messages to see which subscriptions get a copy.",
  steps: [],
  terms: [PRODUCER, TOPIC, SUBSCRIPTION, FILTER],
  simplification: SIMPLIFICATION,
};

export const topicScenarios: Scenario<TopicSetup>[] = [
  {
    id: "filtered-subscriptions",
    name: "Filtered subscriptions",
    title: "A topic with filtered subscriptions",
    setup: {
      subscriptions: [
        { name: "all-orders", filter: { type: "true" } },
        {
          name: "europe",
          filter: { type: "correlation", properties: { region: "EU" } },
        },
        {
          name: "big-orders",
          filter: { type: "sql", expression: "total > 100" },
        },
      ],
    },
    explanation:
      "A producer publishes to a topic instead of a queue. Every subscription whose filter matches gets its own copy. " +
      "Filters look at the properties of a message, never at its body.",
    steps: [
      "Publish as it is: two subscriptions match.",
      "Change total to 500 and publish again.",
      "Inspect a message to see the properties the filters read.",
      "Create a subscription of your own. It gets no copy of earlier messages.",
    ],
    terms: [TOPIC, SUBSCRIPTION, FILTER],
    simplification: SIMPLIFICATION,
  },
];

export const topicPages = [topicSandbox, ...topicScenarios];

/** The Sandbox or Scenario with this path. */
export function findTopicScenario(
  id: string | undefined
): Guide<TopicSetup> | undefined {
  return topicPages.find((page) => page.id === id);
}
