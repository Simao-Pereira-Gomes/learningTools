import type { ActorId } from "../../../engine";
import { HEIGHT, WIDTH, type Point } from "../layout";
import { PRODUCER } from "../rules";
import { TOPIC } from "./rules";

/** The centre of each Actor. Subscriptions share the right-hand column. */
export function position(id: ActorId, subscriptionIds: ActorId[]): Point {
  if (id === PRODUCER) return { x: 90, y: HEIGHT / 2 };
  if (id === TOPIC) return { x: 420, y: HEIGHT / 2 };
  const index = subscriptionIds.indexOf(id);
  return {
    x: WIDTH - 165,
    y: (HEIGHT * (index + 1)) / (subscriptionIds.length + 1),
  };
}
