<script lang="ts">
  import { untrack } from 'svelte'
  import Frame from '../../../frame/Frame.svelte'
  import { createPlayback } from '../../../frame/playback.svelte'
  import Explanation from '../Explanation.svelte'
  import type { Scenario } from '../scenarios'
  import Actions from './Actions.svelte'
  import { describe } from './describe'
  import Details from './Details.svelte'
  import Diagram from './Diagram.svelte'
  import { topicRulesFor, type TopicSetup } from './rules'

  let { scenario }: { scenario: Scenario<TopicSetup> } = $props()

  // Read once: the parent creates a new instance for another Scenario.
  const playback = createPlayback(untrack(() => topicRulesFor(scenario.setup)))
</script>

<Frame title="Azure Service Bus" {playback} {describe}>
  {#snippet diagram()}
    <Diagram replay={playback.current} />
  {/snippet}
  {#snippet actions()}
    <Actions state={playback.current.state} perform={playback.perform} />
    <Details state={playback.current.state} />
  {/snippet}
  {#snippet explanation()}
    <Explanation {scenario} />
  {/snippet}
</Frame>
