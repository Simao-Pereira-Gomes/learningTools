<script lang="ts">
  import Frame from '../../frame/Frame.svelte'
  import { createPlayback } from '../../frame/playback.svelte'
  import Actions from './Actions.svelte'
  import { describe } from './describe'
  import Diagram from './Diagram.svelte'
  import Explanation from './Explanation.svelte'
  import { rules } from './rules'

  const playback = createPlayback(rules)
</script>

<Frame title="Azure Service Bus" {playback} {describe}>
  {#snippet diagram()}
    <Diagram replay={playback.current} />
  {/snippet}
  {#snippet actions()}
    <Actions perform={playback.perform} />
  {/snippet}
  {#snippet explanation()}
    <Explanation />
  {/snippet}
</Frame>
