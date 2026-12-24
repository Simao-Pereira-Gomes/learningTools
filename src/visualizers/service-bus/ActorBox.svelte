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
  }

  let { kind, name, at, status, width = BOX.width }: Props = $props()
</script>

<rect x={at.x - width / 2} y={at.y - BOX.height / 2} {width} height={BOX.height} rx="8" />
<ActorIcon {kind} x={at.x - width / 2 + 6} y={at.y - BOX.height / 2 + 6} />
<text x={at.x} y={at.y - 16}>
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
