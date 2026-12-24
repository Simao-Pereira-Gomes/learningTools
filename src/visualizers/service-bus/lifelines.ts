// The life of each Message in a Queue as spans of time, read from the event log.
import type { LoggedEvent, Moment } from "../../engine";
import { actorName } from "./names";

export type Stage = "sending" | "waiting" | "processing" | "completed" | "dead";

export interface Span {
  stage: Stage;
  from: Moment;
  to: Moment;
  label: string;
}

export interface Lifeline {
  messageId: string;
  spans: Span[];
}

const STARTS: Record<string, Stage> = {
  sent: "sending",
  enqueued: "waiting",
  received: "processing",
  abandoned: "waiting",
  failed: "waiting",
  lockExpired: "waiting",
  processed: "completed",
  deadLettered: "dead",
};

const LABELS: Record<Stage, string> = {
  sending: "sending",
  waiting: "waiting",
  processing: "processing",
  completed: "completed",
  dead: "dead-lettered",
};

/** How long the end of a Message's life is drawn for. */
export const END_MS = 1500;

/** The start of a stage in the life of whatever `id` names. */
export interface Change {
  id: string;
  stage: Stage;
  at: Moment;
  label: string;
}

/** Turns stage changes, in the order they were logged, into one row of spans for each id. */
export function spansFrom(changes: Change[], moment: Moment): Lifeline[] {
  const lines = new Map<string, Span[]>();
  for (const { id, stage, at, label } of changes) {
    const spans = lines.get(id) ?? [];
    lines.set(id, spans);
    const last = spans.at(-1);
    if (last) last.to = at;
    const ends = stage === "completed" || stage === "dead";
    spans.push({ stage, from: at, to: ends ? at + END_MS : moment, label });
  }
  // A span that ended the moment it began, such as before dead-lettering, is nothing to see.
  return [...lines].map(([messageId, spans]) => ({
    messageId,
    spans: spans.filter(
      (span, index) => index === spans.length - 1 || span.to > span.from
    ),
  }));
}

export function lifelines(events: LoggedEvent[], moment: Moment): Lifeline[] {
  const changes = events.flatMap(({ kind, actorId, messageId, at }) => {
    const stage = STARTS[kind];
    if (!stage || !messageId) return [];
    const label = stage === "processing" ? actorName(actorId!) : LABELS[stage];
    return [{ id: messageId, stage, at, label }];
  });
  return spansFrom(changes, moment);
}
