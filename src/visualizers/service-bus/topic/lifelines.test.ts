import { expect, test } from "vitest";
import { replay } from "../../../engine";
import { copyLifelines } from "./lifelines";
import { topicRulesFor, type Action } from "./rules";

test("each Subscription given a copy has a row of its own, and a paused one shows it waiting", () => {
  const everything = { type: "true" } as const;
  const rules = topicRulesFor({
    subscriptions: [
      { name: "a", filter: everything },
      { name: "b", filter: everything },
    ],
  });
  const actions: { at: number; action: Action }[] = [
    {
      at: 0,
      action: { type: "toggleConsumer", subscriptionId: "subscription:b" },
    },
    { at: 0, action: { type: "publish", subject: "order", properties: {} } },
  ];
  const run = replay(rules, { seed: 1, actions }, 10_000);

  const rows = copyLifelines(run.events, run.moment).map((l) => [
    l.messageId,
    l.spans.map((s) => s.stage),
  ]);

  expect(rows).toEqual([
    ["msg-1 · a", ["sending", "waiting", "processing", "completed"]],
    ["msg-1 · b", ["sending", "waiting"]],
  ]);
});
