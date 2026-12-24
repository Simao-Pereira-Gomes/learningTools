<script lang="ts">
  import { MAX_CONSUMERS, type Action, type State } from './rules'

  let { state, perform }: { state: State; perform: (action: Action) => void } = $props()

  const newest = $derived(state.consumers.filter((c) => !c.stopping).at(-1))
</script>

<button onclick={() => perform({ type: 'send', body: 'New order' })}>Send message</button>
<button disabled={state.consumers.length >= MAX_CONSUMERS} onclick={() => perform({ type: 'addConsumer' })}>
  Add consumer
</button>
<button disabled={!newest} onclick={() => perform({ type: 'removeConsumer', consumerId: newest!.id })}>
  Remove consumer
</button>
