<script lang="ts">
  import { actorName } from './names'
  import DeadLetters from './DeadLetters.svelte'
  import { BAD_BODY, MAX_CONSUMERS, type Action, type State } from './rules'

  let { state, perform }: { state: State; perform: (action: Action) => void } = $props()

  const newest = $derived(state.consumers.filter((c) => !c.stopping).at(-1))
</script>

<button onclick={() => perform({ type: 'send', body: 'New order' })}>Send message</button>
<button onclick={() => perform({ type: 'send', body: BAD_BODY })}>Send bad message</button>
<button disabled={state.consumers.length >= MAX_CONSUMERS} onclick={() => perform({ type: 'addConsumer' })}>
  Add consumer
</button>
<button disabled={!newest} onclick={() => perform({ type: 'removeConsumer', consumerId: newest!.id })}>
  Remove consumer
</button>
<DeadLetters messages={state.queue.deadLetters} />

<div class="consumers">
  {#each state.consumers as { id, message, slow, crashed } (id)}
    <div role="group" aria-label={actorName(id)}>
      <span>{actorName(id)}</span>
      <button disabled={!message} onclick={() => perform({ type: 'complete', consumerId: id })}>Complete</button>
      <button disabled={!message} onclick={() => perform({ type: 'abandon', consumerId: id })}>Abandon</button>
      <button disabled={crashed} onclick={() => perform({ type: slow ? 'speedUp' : 'slowDown', consumerId: id })}>
        {slow ? 'Speed up' : 'Slow down'}
      </button>
      <button disabled={crashed} onclick={() => perform({ type: 'crash', consumerId: id })}>Crash</button>
    </div>
  {/each}
</div>

<style>
  .consumers {
    flex-basis: 100%;
  }

  [role='group'] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.5rem;
  }
</style>
