<script lang="ts">
  import type { Replay } from '../../../engine'
  import ActorBox from '../ActorBox.svelte'
  import { HEIGHT, WIDTH } from '../layout'
  import MessageDot from '../MessageDot.svelte'
  import { PRODUCER } from '../rules'
  import { describeFilter } from './filters'
  import { position } from './layout'
  import { actorName } from './names'
  import { TOPIC, type State } from './rules'

  let { replay }: { replay: Replay<State> } = $props()

  /** The newest copies drawn in a Subscription's box. */
  const DOTS = 5

  const subscriptions = $derived(replay.state.subscriptions)
  const ids = $derived(subscriptions.map((s) => s.id))

  // Long text would spill out of its box. The list under the controls shows it in full.
  const short = (text: string) => (text.length > 15 ? `${text.slice(0, 14)}…` : text)

  const travelling = $derived(
    replay.inFlight.map(({ message, from, to, sentAt, arrivesAt }) => {
      const start = position(from, ids)
      const end = position(to, ids)
      const done = (replay.moment - sentAt) / (arrivesAt - sentAt)
      return {
        key: `${message.id} ${to}`,
        text: message.id,
        x: start.x + (end.x - start.x) * done,
        y: start.y + (end.y - start.y) * done,
        label: `${message.id} moving from ${actorName(from)} to ${actorName(to)}`,
      }
    }),
  )
</script>

<svg viewBox="0 0 {WIDTH} {HEIGHT}">
  <ActorBox kind="producer" name={actorName(PRODUCER)} at={position(PRODUCER, ids)} />
  <ActorBox kind="topic" name={actorName(TOPIC)} at={position(TOPIC, ids)} />
  {#each subscriptions as { id, name, filter, queue } (id)}
    {const at = $derived(position(id, ids))}
    <ActorBox kind="subscription" name={short(name)} status={short(describeFilter(filter))} {at} />
    {#each queue.waiting.slice(-DOTS) as message, index (message.id)}
      <MessageDot x={at.x - 56 + index * 28} y={at.y + 24} text={message.id} label="{name} holds {message.id}" />
    {/each}
  {/each}

  {#each travelling as dot (dot.key)}
    <MessageDot x={dot.x} y={dot.y + 22} text={dot.text} label={dot.label} />
  {/each}
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    /* Leaves room for the controls below on short, wide screens. */
    max-height: 50vh;
  }
</style>
