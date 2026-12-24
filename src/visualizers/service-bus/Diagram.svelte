<script lang="ts">
  import type { Replay } from '../../engine'
  import ActorBox from './ActorBox.svelte'
  import { DEAD_LETTER_AT, HEIGHT, position, WIDTH } from './layout'
  import MessageDot from './MessageDot.svelte'
  import DeadLetters from './DeadLetters.svelte'
  import { actorName } from './names'
  import { PRODUCER, type State } from './rules'

  let { replay }: { replay: Replay<State> } = $props()

  const queue = $derived(replay.state.queue)
  const consumers = $derived(replay.state.consumers)
  const consumerIds = $derived(consumers.map((c) => c.id))

  const queueAt = $derived(position(queue.id, consumerIds))
  const processing = $derived(
    consumers.flatMap(({ id, message }) =>
      message ? [{ id, message, at: position(id, consumerIds) }] : [],
    ),
  )
  // A Message can be on its way to a Consumer that has since been removed.
  const travelling = $derived(
    replay.inFlight.filter(({ to }) => to === queue.id || consumerIds.includes(to)).map(({ message, from, to, sentAt, arrivesAt }) => {
      const start = position(from, consumerIds)
      const end = position(to, consumerIds)
      const done = (replay.moment - sentAt) / (arrivesAt - sentAt)
      return {
        id: message.id,
        x: start.x + (end.x - start.x) * done,
        y: start.y + (end.y - start.y) * done,
        label: `${message.id} moving from ${actorName(from)} to ${actorName(to)}`,
      }
    }),
  )
</script>

<div class="diagram">
  <DeadLetters messages={queue.deadLetters} />
  <svg viewBox="0 0 {WIDTH} {HEIGHT}">
    <ActorBox kind="producer" name={actorName(PRODUCER)} at={position(PRODUCER, consumerIds)} />
    <ActorBox kind="queue" name={actorName(queue.id)} at={position(queue.id, consumerIds)} />
    <ActorBox kind="queue" name="Dead-letter queue" at={DEAD_LETTER_AT} width={230} />
    {#each consumers as consumer (consumer.id)}
      <ActorBox
        kind="consumer"
        name={actorName(consumer.id)}
        status={consumer.crashed ? 'crashed' : consumer.stopping ? 'stopping' : consumer.slow ? 'slow' : undefined}
        at={position(consumer.id, consumerIds)}
      />
    {/each}

    {#each queue.waiting as message, index (message.id)}
      <MessageDot
        x={queueAt.x - 56 + (index % 5) * 28}
        y={queueAt.y + 22}
        text={message.id}
        label="{message.id} waiting in {actorName(queue.id)}"
      />
    {/each}

    {#each queue.deadLetters as message, index (message.id)}
      <MessageDot
        x={DEAD_LETTER_AT.x - 56 + (index % 5) * 28}
        y={DEAD_LETTER_AT.y + 22}
        text={message.id}
        label="{message.id} in the dead-letter queue"
      />
    {/each}

    {#each queue.locked as { token, message, expiresAt }, index (token)}
      <text class="lock" x={queueAt.x} y={queueAt.y + 72 + index * 22}>
        {message.id}: lock {Math.ceil((expiresAt - replay.moment) / 1000)}s, delivery {message.deliveryCount}
      </text>
    {/each}

    {#each processing as { id, message, at } (id)}
      <MessageDot x={at.x} y={at.y + 22} text={message.id} label="{actorName(id)} is processing {message.id}" />
    {/each}

    {#each travelling as dot (dot.id)}
      <MessageDot x={dot.x} y={dot.y + 22} text={dot.id} label={dot.label} />
    {/each}
  </svg>
</div>

<style>
  .diagram {
    position: relative;
  }

  svg {
    display: block;
    width: 100%;
    /* Leaves room for the controls below on short, wide screens. */
    max-height: 62vh;
  }

  .lock {
    fill: var(--text);
    text-anchor: middle;
    font-size: 17px;
  }
</style>
