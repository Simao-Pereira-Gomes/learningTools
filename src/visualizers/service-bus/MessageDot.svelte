<script lang="ts">
  let { x, y, text, label }: { x: number; y: number; text: string; label: string } = $props()
</script>

<g role="img" aria-label={label} transform="translate({x} {y})">
  <circle r="13" />
  <text y="3">{text.replace('msg-', '#')}</text>
</g>

<style>
  circle {
    fill: var(--accent);
  }

  text {
    fill: var(--on-accent);
    text-anchor: middle;
    font-size: 13px;
    font-weight: 600;
  }
</style>
