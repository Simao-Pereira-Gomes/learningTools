import type { LoggedEvent } from "../../../engine";
import { actorName } from "./names";

const sentences: Record<string, (actor: string, message?: string) => string> = {
  subscriptionAdded: (actor) => `Subscription ${actor} was created`,
  published: (actor, message) => `${actor} published ${message}`,
  matched: (actor, message) => `${message} matched ${actor}`,
  filteredOut: (actor, message) => `${message} did not match ${actor}`,
  discarded: (_, message) =>
    `${message} matched no subscription and was delivered nowhere`,
  enqueued: (actor, message) => `${actor} stored ${message}`,
  received: (actor, message) => `${actor} received ${message}`,
  processed: (actor, message) => `${actor} completed ${message}`,
  consumerPaused: (actor) => `${actor} was paused`,
  consumerResumed: (actor) => `${actor} resumed`,
};

export function describe({ kind, actorId, messageId }: LoggedEvent): string {
  return sentences[kind]!(actorName(actorId!), messageId);
}
