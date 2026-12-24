<script lang="ts">
  import { BOX, type Point } from './layout'

  let { name, at }: { name: string; at: Point } = $props()
</script>

<rect x={at.x - BOX.width / 2} y={at.y - BOX.height / 2} width={BOX.width} height={BOX.height} rx="8" />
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
  }
</style>
