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

export function lifelines(events: LoggedEvent[], moment: Moment): Lifeline[] {
  const lines = new Map<string, Span[]>();
  for (const { kind, actorId, messageId, at } of events) {
    const stage = STARTS[kind];
    if (!stage || !messageId) continue;
    const spans = lines.get(messageId) ?? [];
    lines.set(messageId, spans);
    const last = spans.at(-1);
    if (last) last.to = at;
    const label = stage === "processing" ? actorName(actorId!) : LABELS[stage];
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
