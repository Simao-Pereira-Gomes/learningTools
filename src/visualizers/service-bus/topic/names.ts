import type { ActorId } from "../../../engine";
import { PRODUCER } from "../rules";
import { subscriptionName, TOPIC } from "./rules";

/** What the viewer calls each Actor. A Subscription goes by its own name. */
export function actorName(id: ActorId): string {
  if (id === PRODUCER) return "Producer";
  if (id === TOPIC) return "Topic";
  if (id.startsWith("consumer:"))
    return `${subscriptionName(id.slice("consumer:".length))} consumer`;
  return subscriptionName(id);
}
