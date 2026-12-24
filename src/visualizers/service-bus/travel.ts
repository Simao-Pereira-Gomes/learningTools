import type { ActorId, Transit } from "../../engine";
import type { Point } from "./layout";

/** The least space between the centres of two dots. */
export const DOT_SPACING = 60;

/** Where dots that would cover one another go instead, in spacings above or below the path. */
const LANES = [0, 1, -1, 2, -2, 3];

export interface Scene {
  /** The centre of an Actor's box. */
  position: (id: ActorId) => Point;
  halfWidth: (id: ActorId) => number;
  actorName: (id: ActorId) => string;
}

export interface Dot extends Point {
  key: string;
  /** The Message's id, or how many are folded into this dot. */
  text: string;
  label: string;
}

/** A point on the side of a box that faces `other`, part of the way towards it. */
function side(at: Point, halfWidth: number, other: Point): Point {
  // Enough that the dots of neighbouring destinations are apart from the start.
  return {
    x: at.x + Math.sign(other.x - at.x) * halfWidth,
    y: at.y + (other.y - at.y) * 0.4,
  };
}

/** The wire between two Actors, which leaves and arrives level. */
export function wire(from: ActorId, to: ActorId, scene: Scene): string {
  const start = side(
    scene.position(from),
    scene.halfWidth(from),
    scene.position(to)
  );
  const end = side(
    scene.position(to),
    scene.halfWidth(to),
    scene.position(from)
  );
  const middle = (start.x + end.x) / 2;
  return `M${start.x} ${start.y} C${middle} ${start.y} ${middle} ${end.y} ${end.x} ${end.y}`;
}

/** The point a fraction `t` of the way along that wire. It slows at both ends. */
function alongWire(start: Point, end: Point, t: number): Point {
  const u = 1 - t;
  const middle = (start.x + end.x) / 2;
  return {
    x: u ** 3 * start.x + 3 * u * t * middle + t ** 3 * end.x,
    y: start.y + (end.y - start.y) * t * t * (3 - 2 * t),
  };
}

/** Where to draw the Messages in flight at `moment`, none on top of another. */
export function travellingDots(
  inFlight: Transit[],
  moment: number,
  scene: Scene
): Dot[] {
  const dots: Dot[] = [];
  const isFree = (x: number, y: number) =>
    dots.every((dot) => Math.hypot(dot.x - x, dot.y - y) >= DOT_SPACING - 2);

  const placed = inFlight.map(({ message, from, to, sentAt, arrivesAt }) => {
    const start = side(
      scene.position(from),
      scene.halfWidth(from),
      scene.position(to)
    );
    const end = side(
      scene.position(to),
      scene.halfWidth(to),
      scene.position(from)
    );
    const done = (moment - sentAt) / (arrivesAt - sentAt);
    return {
      route: `${from} ${to}`,
      description: `moving from ${scene.actorName(from)} to ${scene.actorName(to)}`,
      message,
      ...alongWire(start, end, done),
    };
  });

  /** The dot last drawn for each route, and how many Messages it stands for. */
  const last = new Map<string, { dot: Dot; count: number }>();
  const draw = (
    { route, description, message, x }: (typeof placed)[number],
    y: number
  ) => {
    const dot = {
      key: `${message.id} ${route}`,
      x,
      y,
      text: message.id,
      label: `${message.id} ${description}`,
    };
    dots.push(dot);
    last.set(route, { dot, count: 1 });
  };

  // First a dot for every route, so that none is crowded out by the others.
  const others = placed.filter((one) => {
    if (last.has(one.route) || !isFree(one.x, one.y)) return true;
    draw(one, one.y);
    return false;
  });
  for (const one of others) {
    const free = LANES.map((lane) => one.y + lane * DOT_SPACING).find((y) =>
      isFree(one.x, y)
    );
    const group = last.get(one.route);
    if (free !== undefined) draw(one, free);
    // With no dot of its own route to count it, it has to cover another.
    else if (!group) draw(one, one.y);
    else {
      // The last dot of the route gives up its place to the count, which includes it.
      group.count++;
      const { dot, count } = group;
      Object.assign(dot, {
        key: `more ${one.route}`,
        text: `+${count}`,
        label: `${count} more messages ${one.description}`,
      });
    }
  }
  return dots;
}
