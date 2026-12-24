<!-- The Messages a box holds, in rows. Any that do not fit are counted. -->
<script lang="ts">
  import type { Point } from './layout'
  import MessageDot from './MessageDot.svelte'
  import { slots } from './slots'

  interface Props {
    messages: { id: string }[]
    /** The middle of the first row. */
    at: Point
    perRow: number
    rows?: number
    /** What each dot says of its Message. */
    label: (id: string) => string
    /** What the last dot says of those not drawn. */
    moreLabel: (count: number) => string
  }

  let { messages, at, perRow, rows = 1, label, moreLabel }: Props = $props()

  const placed = $derived(slots(messages, perRow, rows))
</script>

{#each placed.shown as { item, x, y } (item.id)}
  <MessageDot x={at.x + x} y={at.y + y} text={item.id} label={label(item.id)} />
{/each}
{#if placed.hidden > 0}
  <MessageDot x={at.x + placed.more.x} y={at.y + placed.more.y} text="+{placed.hidden}" label={moreLabel(placed.hidden)} />
{/if}
