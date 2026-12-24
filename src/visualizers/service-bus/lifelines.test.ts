import { describe, expect, test } from "vitest";
import { END_MS, lifelines } from "./lifelines";

describe("lifelines", () => {
  test("each span runs until the next thing that happens to its Message", () => {
    const [line] = lifelines(
      [
        { kind: "sent", actorId: "producer", messageId: "msg-1", at: 0 },
        { kind: "enqueued", actorId: "queue", messageId: "msg-1", at: 1000 },
        {
          kind: "received",
          actorId: "consumer-2",
          messageId: "msg-1",
          at: 2000,
        },
        { kind: "consumerCrashed", actorId: "consumer-2", at: 2500 },
        { kind: "lockExpired", actorId: "queue", messageId: "msg-1", at: 9000 },
      ],
      9500
    );

    expect(line!.spans.map(({ label, from, to }) => [label, from, to])).toEqual(
      [
        ["sending", 0, 1000],
        ["waiting", 1000, 2000],
        ["Consumer 2", 2000, 9000],
        ["waiting", 9000, 9500],
      ]
    );
  });

  test("a finished Message stops growing", () => {
    const [line] = lifelines(
      [
        {
          kind: "processed",
          actorId: "consumer-1",
          messageId: "msg-1",
          at: 3000,
        },
      ],
      60_000
    );

    expect(line!.spans).toEqual([
      { stage: "completed", from: 3000, to: 3000 + END_MS, label: "completed" },
    ]);
  });
});
