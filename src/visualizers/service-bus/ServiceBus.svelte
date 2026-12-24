<script lang="ts">
  import { untrack } from 'svelte'
  import Frame from '../../frame/Frame.svelte'
  import { createPlayback } from '../../frame/playback.svelte'
  import Actions from './Actions.svelte'
  import { describe } from './describe'
  import Diagram from './Diagram.svelte'
  import Explanation from './Explanation.svelte'
  import { rulesFor } from './rules'
  import type { Scenario } from './scenarios'

  let { scenario }: { scenario: Scenario } = $props()

  // Read once: the parent creates a new instance for another Scenario.
  const playback = createPlayback(untrack(() => rulesFor(scenario.setup)))
</script>

<Frame title="Azure Service Bus" {playback} {describe}>
  {#snippet diagram()}
    <Diagram replay={playback.current} />
  {/snippet}
  {#snippet actions()}
    <Actions state={playback.current.state} perform={playback.perform} />
  {/snippet}
  {#snippet explanation()}
    <Explanation {scenario} />
  {/snippet}
</Frame>
