<!-- Our own simple icons for the kinds of Actor. No vendor icons. -->
<script lang="ts">
  export type ActorKind =
    "producer" | "queue" | "consumer" | "topic" | "subscription";

  let { kind, x, y }: { kind: ActorKind; x: number; y: number } = $props();

  // Drawn on a 16 by 16 grid.
  const paths: Record<ActorKind, string> = {
    producer: "M2 8h11M9 4l4 4-4 4",
    queue: "M2 3v10M6 3v10M10 3v10M14 3v10",
    consumer: "M14 8H3M7 4L3 8l4 4",
    topic: "M2 8h5M7 8l7-5M7 8h7M7 8l7 5",
    subscription: "M2 3h12l-5 6v5l-2-2V9z",
  };
</script>

<path d={paths[kind]} transform="translate({x} {y})" aria-hidden="true" />

<style>
  path {
    fill: none;
    stroke: var(--primary);
    stroke-width: 2.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
