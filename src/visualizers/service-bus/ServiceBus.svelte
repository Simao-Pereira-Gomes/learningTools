<script lang="ts">
  import { untrack } from 'svelte'
  import type { SharedRun } from '../../engine'
  import Frame from '../../frame/Frame.svelte'
  import { createPlayback } from '../../frame/playback.svelte'
  import { linkTo } from '../../frame/shareLink'
  import Actions from './Actions.svelte'
  import { describe } from './describe'
  import Diagram from './Diagram.svelte'
  import Explanation from './Explanation.svelte'
  import { rulesFor, type Action } from './rules'
  import type { Scenario } from './scenarios'

  let { scenario, shared }: { scenario: Scenario; shared?: SharedRun<Action> } = $props()

  // Read once: the parent creates a new instance for another Scenario or Share link.
  const playback = createPlayback(
    untrack(() => rulesFor(scenario.setup)),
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
  {/snippet}
  {#snippet explanation()}
    <Explanation {scenario} />
  {/snippet}
</Frame>
