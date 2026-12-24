import type { ActorId } from "../../engine";
import { PRODUCER, QUEUE } from "./rules";

export const WIDTH = 960;
export const HEIGHT = 540;
/** A Subscription or the Topic. */
export const BOX = { width: 200, height: 90 };
export const PRODUCER_BOX = { width: 140, height: 90 };
/** A Queue is a wide pill, to hold rows of waiting Messages. */
export const QUEUE_BOX = { width: 368, height: 146 };
/** Wide enough for its status and buttons, short enough for four in a column. */
export const CONSUMER_BOX = { width: 290, height: 102 };

export interface Point {
  x: number;
  y: number;
}

const MIDDLE = 260;

/** Completed Messages are shown above the Queue. */
export const COMPLETED_AT = { x: 405, y: 64 };
/** The dead-letter queue sits below its Queue. */
export const DEAD_LETTER_AT = { x: 405, y: 478 };
export const DEAD_LETTER_BOX = { width: 340, height: 104 };

/** The centre of each Actor. Consumers share the right-hand column. */
export function position(id: ActorId, consumerIds: ActorId[]): Point {
  if (id === PRODUCER) return { x: 78, y: MIDDLE };
  if (id === QUEUE) return { x: 405, y: MIDDLE };
  const index = consumerIds.indexOf(id);
  return {
    x: WIDTH - CONSUMER_BOX.width / 2 - 4,
    y: (HEIGHT * (index + 1)) / (consumerIds.length + 1),
  };
}
