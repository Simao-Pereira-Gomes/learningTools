<script lang="ts">
  import ActorIcon, { type ActorKind } from './ActorIcon.svelte'
  import { BOX, type Point } from './layout'

  let { kind, name, at }: { kind: ActorKind; name: string; at: Point } = $props()
</script>

<rect x={at.x - BOX.width / 2} y={at.y - BOX.height / 2} width={BOX.width} height={BOX.height} rx="8" />
<ActorIcon {kind} x={at.x - BOX.width / 2 + 6} y={at.y - BOX.height / 2 + 6} />
<text x={at.x} y={at.y - 16}>{name}</text>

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
</style>
