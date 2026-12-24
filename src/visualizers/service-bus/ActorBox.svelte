<script lang="ts">
  import ActorIcon, { type ActorKind } from "./ActorIcon.svelte";
  import { BOX, type Point } from "./layout";

  interface Props {
    kind: ActorKind;
    name: string;
    at: Point;
    /** Shown in brackets under the name. */
    status?: string;
    width?: number;
    height?: number;
    tone?: "primary" | "warn" | "destructive";
    /** Everything on one line at the top, leaving the box to what it holds. */
    compact?: boolean;
  }

  let {
    kind,
    name,
    at,
    status,
    width = BOX.width,
    height = BOX.height,
    tone,
    compact = false,
  }: Props = $props();

  const top = $derived(at.y - height / 2);
</script>

<g class={tone}>
  <rect
    x={at.x - width / 2}
    y={top}
    {width}
    {height}
    rx={kind === "queue" ? height / 2 : 16}
  />
  <ActorIcon
    {kind}
    x={compact ? at.x - width / 2 + 12 : at.x - 8}
    y={top + 12}
  />
  <text x={at.x} y={top + (compact ? 26 : 52)}>
    {name}
    {#if status}
      <tspan
        x={compact ? undefined : at.x}
        dx={compact ? 6 : 0}
        dy={compact ? 0 : 22}
      >
        ({status})
      </tspan>
    {/if}
  </text>
</g>

<style>
  rect {
    fill: var(--card);
    stroke: var(--border);
    stroke-width: 2;
    transition:
      stroke 0.3s,
      fill 0.3s;
  }

  .primary rect {
    stroke: var(--primary);
    fill: color-mix(in srgb, var(--primary) 9%, var(--card));
  }

  .warn rect {
    stroke: var(--warn);
  }

  .destructive rect {
    stroke: var(--destructive);
    stroke-dasharray: 6 4;
    fill: color-mix(in srgb, var(--destructive) 9%, var(--card));
  }

  text {
    fill: var(--foreground);
    text-anchor: middle;
    font-weight: 600;
    font-size: 24px;
  }

  tspan {
    font-size: 17px;
    fill: var(--muted-foreground);
  }
</style>
