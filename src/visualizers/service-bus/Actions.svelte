<script lang="ts">
  import type { Action } from './rules'

  let { perform }: { perform: (action: Action) => void } = $props()
</script>

<button onclick={() => perform({ type: 'send', body: 'New order' })}>Send message</button>
