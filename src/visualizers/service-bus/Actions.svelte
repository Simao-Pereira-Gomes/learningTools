<script lang="ts">
  import { actorName } from './names'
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
  /* A column for each Consumer, so that four of them stay on screen. */
  .consumers {
    flex-basis: 100%;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
    gap: 0.5rem;
  }

  [role='group'] {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-content: start;
    gap: 0.25rem;
  }

  [role='group'] span {
    grid-column: 1 / -1;
  }

  [role='group'] button {
    padding: 0.25rem;
  }

  /* A narrow projector: still four columns. */
  @media (max-width: 1200px) {
    .consumers {
      grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
    }

    .consumers [role='group'] button {
      padding: 0.25rem 0;
      font-size: 16px;
    }
  }
</style>
