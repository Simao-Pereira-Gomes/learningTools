// The life of each copy of a Message, one for every Subscription that was given one.
import type { LoggedEvent, Moment } from "../../../engine";
import { spansFrom, type Change, type Lifeline } from "../lifelines";
import { consumerId, subscriptionName } from "./rules";

const CONSUMER = consumerId("");

export function copyLifelines(
  events: LoggedEvent[],
  moment: Moment
): Lifeline[] {
  const publishedAt = new Map<string, Moment>();
  const changes: Change[] = [];
  for (const { kind, actorId, messageId, at } of events) {
    if (!messageId) continue;
    if (kind === "published") publishedAt.set(messageId, at);
    const id = `${messageId} · ${subscriptionName(actorId!.replace(CONSUMER, ""))}`;
    // A copy sets off from the Producer, though it is only known to be one once it matches.
    if (kind === "matched")
      changes.push({
        id,
        stage: "sending",
        at: publishedAt.get(messageId)!,
        label: "sending",
      });
    if (kind === "enqueued")
      changes.push({ id, stage: "waiting", at, label: "waiting" });
    if (kind === "received")
      changes.push({ id, stage: "processing", at, label: "processing" });
    if (kind === "processed")
      changes.push({ id, stage: "completed", at, label: "completed" });
  }
  return spansFrom(changes, moment);
}
