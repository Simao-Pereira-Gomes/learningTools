<script lang="ts">
  import ActorIcon, { type ActorKind } from './ActorIcon.svelte'
  import { BOX, type Point } from './layout'

  interface Props {
    kind: ActorKind
    name: string
    at: Point
    /** Shown in brackets under the name. */
    status?: string
    width?: number
    height?: number
  }

  let { kind, name, at, status, width = BOX.width, height = BOX.height }: Props = $props()

  const top = $derived(at.y - height / 2)
</script>

<rect x={at.x - width / 2} y={top} {width} {height} rx="8" />
<ActorIcon {kind} x={at.x - width / 2 + 6} y={top + 6} />
<text x={at.x} y={top + 24}>
  {name}
  {#if status}
    <tspan x={at.x} dy="19">({status})</tspan>
  {/if}
</text>

<style>
  rect {
    fill: var(--surface);
    stroke: var(--border);
    stroke-width: 2;
  }

  text {
    fill: var(--text);
    text-anchor: middle;
    font-weight: 600;
    font-size: 20px;
  }

  tspan {
    font-size: 16px;
  }
</style>
