<script lang="ts">
  import type { Replay } from '../../engine'
  import ActorBox from './ActorBox.svelte'
  import HeldMessages from './HeldMessages.svelte'
  import { BOX, DEAD_LETTER_AT, HEIGHT, position, QUEUE_BOX, WIDTH } from './layout'
  import MessageDot from './MessageDot.svelte'
  import DeadLetters from './DeadLetters.svelte'
  import { actorName } from './names'
  import { PRODUCER, type State } from './rules'
  import { travellingDots } from './travel'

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
    travellingDots(
      replay.inFlight.filter(({ to }) => to === queue.id || consumerIds.includes(to)),
      replay.moment,
      {
        position: (id) => position(id, consumerIds),
        halfWidth: (id) => (id === queue.id ? QUEUE_BOX : BOX).width / 2,
        actorName,
      },
    ),
  )

  // Under the Queue: each lock, then each Message waiting to be delivered again.
  const lines = $derived([
    ...queue.locked.map(({ token, message, expiresAt }) => ({
      key: token,
      text: `${message.id}: lock ${Math.ceil((expiresAt - replay.moment) / 1000)}s, delivery ${message.deliveryCount}`,
    })),
    ...queue.waiting
      .filter((message) => message.deliveryCount > 0)
      .map(({ id, deliveryCount }) => ({ key: id, text: `${id}: waiting, delivery count ${deliveryCount}` })),
  ])
  /** As many as there is room for. */
  const LINES = 5
  const shownLines = $derived(lines.length > LINES ? lines.slice(0, LINES - 1) : lines)
</script>

<div class="diagram">
  <DeadLetters messages={queue.deadLetters} />
  <svg viewBox="0 0 {WIDTH} {HEIGHT}">
    <ActorBox kind="producer" name={actorName(PRODUCER)} at={position(PRODUCER, consumerIds)} />
    <ActorBox kind="queue" name={actorName(queue.id)} at={queueAt} {...QUEUE_BOX} />
    <ActorBox kind="queue" name="Dead-letter queue" at={DEAD_LETTER_AT} width={230} />
    {#each consumers as consumer (consumer.id)}
      <ActorBox
        kind="consumer"
        name={actorName(consumer.id)}
        status={consumer.crashed ? 'crashed' : consumer.stopping ? 'stopping' : consumer.slow ? 'slow' : undefined}
        at={position(consumer.id, consumerIds)}
      />
    {/each}

    <HeldMessages
      messages={queue.waiting}
      at={{ x: queueAt.x, y: queueAt.y - 12 }}
      perRow={5}
      rows={3}
      label={(id) => `${id} waiting in ${actorName(queue.id)}`}
      moreLabel={(count) => `${count} more messages waiting in ${actorName(queue.id)}`}
    />
    <HeldMessages
      messages={queue.deadLetters}
      at={{ x: DEAD_LETTER_AT.x, y: DEAD_LETTER_AT.y + 20 }}
      perRow={7}
      label={(id) => `${id} in the dead-letter queue`}
      moreLabel={(count) => `${count} more messages in the dead-letter queue`}
    />

    {#each shownLines as { key, text }, index (key)}
      <text class="lock" x={queueAt.x} y={queueAt.y + 82 + index * 22}>{text}</text>
    {/each}
    {#if lines.length > shownLines.length}
      <text class="lock" x={queueAt.x} y={queueAt.y + 82 + shownLines.length * 22}>
        and {lines.length - shownLines.length} more
      </text>
    {/if}

    {#each processing as { id, message, at } (id)}
      <MessageDot x={at.x} y={at.y + 22} text={message.id} label="{actorName(id)} is processing {message.id}" />
    {/each}

    {#each travelling as dot (dot.key)}
      <MessageDot x={dot.x} y={dot.y} text={dot.text} label={dot.label} />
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
    max-height: var(--diagram-height);
  }

  .lock {
    fill: var(--text);
    text-anchor: middle;
    font-size: 17px;
  }
</style>
