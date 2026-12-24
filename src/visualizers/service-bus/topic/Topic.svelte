<script lang="ts">
  import { untrack } from 'svelte'
  import type { SharedRun } from '../../../engine'
  import Frame from '../../../frame/Frame.svelte'
  import { createPlayback } from '../../../frame/playback.svelte'
  import { linkTo } from '../../../frame/shareLink'
  import Explanation from '../Explanation.svelte'
  import type { Scenario } from '../scenarios'
  import Actions from './Actions.svelte'
  import { describe } from './describe'
  import Details from './Details.svelte'
  import Diagram from './Diagram.svelte'
  import { topicRulesFor, type Action, type TopicSetup } from './rules'

  let { scenario, shared }: { scenario: Scenario<TopicSetup>; shared?: SharedRun<Action> } = $props()

  // Read once: the parent creates a new instance for another Scenario or Share link.
  const playback = createPlayback(
    untrack(() => topicRulesFor(scenario.setup)),
    untrack(() => shared),
  )

  const share = () => linkTo(playback.share('service-bus', scenario.id))
</script>

<Frame title="Azure Service Bus" {playback} {describe} {share}>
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
