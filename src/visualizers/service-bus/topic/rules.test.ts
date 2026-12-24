import { describe, expect, test } from "vitest";
import { replay, type TimedAction } from "../../../engine";
import type { Properties } from "./filters";
import { topicRulesFor, type Action } from "./rules";

const DOCS = "https://learn.microsoft.com/en-us/azure/service-bus-messaging";
const QTS = `${DOCS}/service-bus-queues-topics-subscriptions`;

const rules = topicRulesFor({ subscriptions: [] });
const act = (at: number, action: Action) => ({ at, action });
const subscribe = (name: string) =>
  act(0, { type: "addSubscription", name, filter: { type: "true" } });
const publish = (
  at: number,
  properties: Record<string, string | number | boolean> = {},
  subject = "order"
) => act(at, { type: "publish", subject, properties });
const at = (moment: number, ...actions: TimedAction<Action>[]) =>
  replay(rules, { seed: 1, actions }, moment);

/** The copies each Subscription has been given, whether its Consumer is done with them or not. */
const held = (...actions: TimedAction<Action>[]) =>
  Object.fromEntries(
    at(60_000, ...actions).state.subscriptions.map((s) => [
      s.name,
      [
        ...s.completed,
        ...(s.consumer.message ? [s.consumer.message.id] : []),
        ...s.queue.waiting.map((m) => m.id),
      ],
    ])
  );

describe(`publishing to a Topic (${QTS}#topics-and-subscriptions)`, () => {
  test("a published Message goes to the Topic, and a copy goes on to each Subscription", () => {
    const run = [subscribe("a"), subscribe("b"), publish(0)];

    expect(at(0, ...run).inFlight).toMatchObject([
      { from: "producer", to: "topic" },
    ]);
    expect(at(1000, ...run).inFlight).toMatchObject([
      { from: "topic", to: "subscription:a" },
      { from: "topic", to: "subscription:b" },
    ]);
    expect(held(...run)).toEqual({ a: ["msg-1"], b: ["msg-1"] });
  });
});

describe(`correlation filters (${DOCS}/topic-filters#correlation-filters)`, () => {
  const correlated = (
    name: string,
    conditions: { subject?: string; properties?: Properties }
  ) =>
    act(0, {
      type: "addSubscription",
      name,
      filter: { type: "correlation", ...conditions },
    });

  test("only a Subscription whose filter matches receives a copy", () => {
    const run = [
      correlated("europe", { properties: { region: "EU" } }),
      publish(0, { region: "US" }),
      publish(0, { region: "EU" }),
    ];

    expect(held(...run)).toEqual({ europe: ["msg-2"] });
  });

  test("every condition must match, on system and application properties", () => {
    const run = [
      correlated("a", { subject: "order", properties: { region: "EU" } }),
      publish(0, { region: "EU" }, "order"),
      publish(0, { region: "EU" }, "refund"),
      publish(0, { region: "US" }, "order"),
      publish(0, {}, "order"),
    ];

    expect(held(...run)).toEqual({ a: ["msg-1"] });
  });

  test("string comparison is case-sensitive", () => {
    const run = [
      correlated("europe", { properties: { region: "EU" } }),
      publish(0, { region: "eu" }),
    ];

    expect(held(...run)).toEqual({ europe: [] });
  });

  // The documentation does not say how types compare. Our choice, stated in the Simplification note.
  test("a number does not match the same digits as text", () => {
    const run = [
      correlated("a", { properties: { total: 5 } }),
      publish(0, { total: "5" }),
      publish(0, { total: 5 }),
    ];

    expect(held(...run)).toEqual({ a: ["msg-2"] });
  });

  // A filter is its conditions, so one with none, or with half of one, is a mistake.
  test.each([
    ["no condition", {}],
    ["a value and no property", { properties: { "": "EU" } }],
    ["a property and no value", { properties: { region: "" } }],
  ])("a filter with %s is refused", (_, conditions) => {
    expect(held(correlated("a", conditions))).toEqual({});
  });
});

const SQL = `${DOCS}/service-bus-messaging-sql-filter`;

describe(`SQL filters (${SQL})`, () => {
  const message = {
    region: "EU",
    total: 150,
    urgent: true,
    "order id": "O'Neil",
  };
  const selects = (expression: string, properties: Properties = message) =>
    held(
      act(0, {
        type: "addSubscription",
        name: "s",
        filter: { type: "sql", expression },
      }),
      publish(0, properties)
    ).s!.length === 1;

  test.each([
    "region = 'EU'",
    "region <> 'US'",
    "region != 'US'",
    "total > 100",
    "total >= 150",
    "total < 150.5",
    "total <= 150",
    "urgent = TRUE",
    "region IN ('US', 'EU')",
    "region NOT IN ('US', 'UK')",
    "region LIKE 'E%'",
    "region LIKE '_U'",
    "region LIKE 'E%U'",
    "region NOT LIKE 'U%'",
    "missing IS NULL",
    "region IS NOT NULL",
    "EXISTS(region)",
    "[order id] = 'O''Neil'",
    '"order id" IS NOT NULL',
    "user.region = 'EU'",
    "sys.Label = 'order'",
    "REGION = 'EU'",
    "region = 'EU' and total > 100",
    "region = 'US' OR total > 100",
    "not region = 'US'",
    "(region = 'US' OR region = 'EU') AND urgent = TRUE",
  ])("%s selects it", (expression) => {
    expect(selects(expression)).toBe(true);
  });

  test.each([
    "region = 'US'",
    "total > 150",
    "region = 'eu'",
    "region LIKE 'U%'",
    "NOT urgent = TRUE",
    "1 = 0",
  ])("%s does not select it", (expression) => {
    expect(selects(expression)).toBe(false);
  });

  // A missing property makes the result unknown, and only true selects.
  test.each([
    "missing = 'x'",
    "missing <> 'x'",
    "NOT missing = 'x'",
    "missing LIKE 'x%'",
    "missing NOT LIKE 'x%'",
    "missing IN ('x')",
    "missing NOT IN ('x')",
    "missing = 'x' AND region = 'EU'",
    "missing = 'x' OR region = 'US'",
  ])("%s does not select a Message without the property", (expression) => {
    expect(selects(expression)).toBe(false);
  });

  test("true OR unknown is true, and NOT of false AND unknown is true", () => {
    expect(selects("missing = 'x' OR region = 'EU'")).toBe(true);
    expect(selects("NOT (missing = 'x' AND region = 'US')")).toBe(true);
  });

  // Not stated by the documentation. Our choice.
  test("text and numbers never compare", () => {
    expect(selects("total = '150'")).toBe(false);
    expect(selects("total <> '150'")).toBe(false);
  });
});

describe(`filters see properties, never the body (${DOCS}/topic-filters)`, () => {
  test("a true filter, the default rule, receives everything", () => {
    expect(
      held(subscribe("all"), publish(0), publish(0, { region: "EU" }))
    ).toEqual({ all: ["msg-1", "msg-2"] });
  });

  test("a property named like the body is just a property the Message does not have", () => {
    expect(
      held(
        act(0, {
          type: "addSubscription",
          name: "s",
          filter: { type: "sql", expression: "body = 'order'" },
        }),
        publish(0)
      )
    ).toEqual({ s: [] });
  });

  test.each([
    "sys.Body = 'order'",
    "region = ",
    "region = 'EU",
    "region",
    "region = 'EU' )",
    "total + 1 > 2",
  ])(
    "a filter that cannot be used is refused when the Subscription is created: %s",
    (expression) => {
      expect(
        held(
          act(0, {
            type: "addSubscription",
            name: "s",
            filter: { type: "sql", expression },
          })
        )
      ).toEqual({});
    }
  );
});

describe(`delivery to Subscriptions (${DOCS}/service-bus-message-loss-and-duplicates)`, () => {
  test("a Message that matches no filter is delivered nowhere, and the log says so", () => {
    const run = [
      act(0, {
        type: "addSubscription",
        name: "a",
        filter: { type: "sql", expression: "1 = 0" },
      }),
      publish(0),
    ];

    expect(held(...run)).toEqual({ a: [] });
    expect(at(5000, ...run).inFlight).toEqual([]);
    expect(at(5000, ...run).events.map((e) => e.kind)).toEqual([
      "subscriptionAdded",
      "published",
      "filteredOut",
      "discarded",
    ]);
  });

  test("the log records the publish, each match and each copy stored", () => {
    const run = [subscribe("a"), publish(0)];

    // Up to when the copy is stored; what its Consumer does next is tested below.
    expect(at(2000, ...run).events).toEqual([
      { at: 0, kind: "subscriptionAdded", actorId: "subscription:a" },
      { at: 0, kind: "published", actorId: "producer", messageId: "msg-1" },
      {
        at: 1000,
        kind: "matched",
        actorId: "subscription:a",
        messageId: "msg-1",
      },
      {
        at: 2000,
        kind: "enqueued",
        actorId: "subscription:a",
        messageId: "msg-1",
      },
    ]);
  });

  // Not stated outright. Modelled as: only Subscriptions that exist when the Topic receives it.
  test("a Subscription created later gets no copy of an earlier Message", () => {
    const run = [
      publish(0),
      act(1500, {
        type: "addSubscription",
        name: "late",
        filter: { type: "true" },
      }),
    ];

    expect(held(...run)).toEqual({ late: [] });
  });
});

describe(`what the broker adds to a Message (${DOCS}/message-sequencing)`, () => {
  test("each published Message keeps its properties and gets a sequence number", () => {
    const { state } = at(5000, publish(0, { region: "EU" }), publish(100));

    expect(state.published["msg-1"]).toEqual({
      messageId: "msg-1",
      subject: "order",
      contentType: "application/json",
      sequenceNumber: 1,
      enqueuedAt: 1000,
      properties: { region: "EU" },
    });
    expect(state.published["msg-2"]).toMatchObject({
      sequenceNumber: 2,
      enqueuedAt: 1100,
    });
  });
});

describe(`creating a Subscription (${DOCS}/service-bus-quotas)`, () => {
  const add = (name: string) =>
    act(0, { type: "addSubscription", name, filter: { type: "true" } });

  test("a name is needed, of at most 50 characters, and used once", () => {
    expect(
      Object.keys(
        held(
          add(""),
          add("x".repeat(51)),
          add("a"),
          add("A"),
          add("x".repeat(50))
        )
      )
    ).toEqual(["a", "x".repeat(50)]);
  });

  test("SQL filter text is at most 1,024 characters", () => {
    const sql = (length: number) =>
      act(0, {
        type: "addSubscription",
        name: `s${length}`,
        filter: { type: "sql", expression: `a = '${"x".repeat(length - 6)}'` },
      });

    expect(Object.keys(held(sql(1024), sql(1025)))).toEqual(["s1024"]);
  });

  // A limit of the model, so they fit on screen. Service Bus allows 2,000.
  test("there can be no more than four", () => {
    expect(
      Object.keys(held(add("a"), add("b"), add("c"), add("d"), add("e")))
    ).toHaveLength(4);
  });
});

describe(`consuming from a Subscription (${QTS}#topics-and-subscriptions)`, () => {
  const toggle = (moment: number, name: string) =>
    act(moment, {
      type: "toggleConsumer",
      subscriptionId: `subscription:${name}`,
    });
  const state = (moment: number, ...actions: TimedAction<Action>[]) =>
    Object.fromEntries(
      at(moment, ...actions).state.subscriptions.map((s) => [
        s.name,
        { waiting: s.queue.waiting.map((m) => m.id), completed: s.completed },
      ])
    );

  test("each Consumer receives and completes its own copy", () => {
    const run = [subscribe("a"), subscribe("b"), publish(0)];

    expect(state(10_000, ...run)).toEqual({
      a: { waiting: [], completed: ["msg-1"] },
      b: { waiting: [], completed: ["msg-1"] },
    });
  });

  test("copies gather for a paused Consumer while the others carry on, and are taken when it resumes", () => {
    const run = [
      subscribe("a"),
      subscribe("b"),
      toggle(0, "a"),
      publish(0),
      publish(0),
    ];

    expect(state(20_000, ...run)).toEqual({
      a: { waiting: ["msg-1", "msg-2"], completed: [] },
      b: { waiting: [], completed: ["msg-1", "msg-2"] },
    });
    expect(state(40_000, ...run, toggle(20_000, "a")).a).toEqual({
      waiting: [],
      completed: ["msg-1", "msg-2"],
    });
  });

  test("a Consumer paused while processing still completes that Message", () => {
    const run = [subscribe("a"), publish(0), toggle(2500, "a")];

    expect(state(10_000, ...run).a).toEqual({
      waiting: [],
      completed: ["msg-1"],
    });
  });
});
