<script lang="ts">
  import type { Replay } from '../../../engine'
  import ActorBox from '../ActorBox.svelte'
  import HeldMessages from '../HeldMessages.svelte'
  import { BOX, HEIGHT, WIDTH } from '../layout'
  import MessageDot from '../MessageDot.svelte'
  import { PRODUCER } from '../rules'
  import { travellingDots } from '../travel'
  import { describeFilter } from './filters'
  import { position } from './layout'
  import { actorName } from './names'
  import { TOPIC, type State } from './rules'

  let { replay }: { replay: Replay<State> } = $props()

  const subscriptions = $derived(replay.state.subscriptions)
  const ids = $derived(subscriptions.map((s) => s.id))

  // Long text would spill out of its box. The list under the controls shows it in full.
  const short = (text: string) => (text.length > 15 ? `${text.slice(0, 14)}…` : text)

  const travelling = $derived(
    travellingDots(replay.inFlight, replay.moment, {
      position: (id) => position(id, ids),
      halfWidth: () => BOX.width / 2,
      actorName,
    }),
  )
</script>

<svg viewBox="0 0 {WIDTH} {HEIGHT}">
  <ActorBox kind="producer" name={actorName(PRODUCER)} at={position(PRODUCER, ids)} />
  <ActorBox kind="topic" name={actorName(TOPIC)} at={position(TOPIC, ids)} />
  {#each subscriptions as { id, name, filter, queue } (id)}
    {const at = $derived(position(id, ids))}
    <ActorBox kind="subscription" name={short(name)} status={short(describeFilter(filter))} {at} />
    <HeldMessages
      messages={queue.waiting}
      at={{ x: at.x, y: at.y + 24 }}
      perRow={5}
      label={(message) => `${name} holds ${message}`}
      moreLabel={(count) => `${name} holds ${count} more messages`}
    />
  {/each}

  {#each travelling as dot (dot.key)}
    <MessageDot x={dot.x} y={dot.y} text={dot.text} label={dot.label} />
  {/each}
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    max-height: var(--diagram-height);
  }
</style>
