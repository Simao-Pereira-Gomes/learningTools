<!-- Picks the Scenario named by the URL, or by the Share link in it. Each one is a Run of its own. -->
<script lang="ts">
  import type { SharedRun } from '../../engine'
  import DamagedShare from '../../frame/DamagedShare.svelte'
  import { sharedRunInUrl } from '../../frame/shareLink'
  import type { Action } from './rules'
  import { findScenario, sandbox } from './scenarios'
  import ServiceBus from './ServiceBus.svelte'
  import type { Action as TopicAction } from './topic/rules'
  import { findTopicScenario } from './topic/scenarios'
  import Topic from './topic/Topic.svelte'

  const fromUrl = () => ({
    // The segment after `#/service-bus/`.
    id: location.hash.replace(/^#\/?/, '').split('?')[0].split('/')[1],
    shared: sharedRunInUrl<unknown>(),
  })

  // A Share link names its own Scenario. Anything unknown opens the Sandbox.
  function choose(id: string | undefined, shared: SharedRun<unknown> | undefined) {
    const wanted = shared?.scenario ?? id ?? ''
    const topic = findTopicScenario(wanted)
    return topic
      ? { topic, shared: shared as SharedRun<TopicAction> | undefined }
      : { queue: findScenario(wanted) ?? sandbox, shared: shared as SharedRun<Action> | undefined }
  }

  /** A link can be readable yet name something this site does not have. */
  function opens({ visualizer, scenario }: SharedRun<unknown>) {
    return visualizer === 'service-bus' && [sandbox, findScenario(scenario), findTopicScenario(scenario)].some((s) => s?.id === scenario)
  }

  let page = $state.raw(fromUrl())
</script>

<svelte:window onhashchange={() => (page = fromUrl())} />

{#key page}
  {#await page.shared then shared}
    {#if shared === 'damaged' || (shared && !opens(shared))}
      <DamagedShare what="link" freshHref="#/service-bus" />
    {:else}
      {const chosen = $derived(choose(page.id, shared))}
      {#if chosen.topic}
        <Topic scenario={chosen.topic} shared={chosen.shared} />
      {:else}
        <ServiceBus scenario={chosen.queue} shared={chosen.shared} />
      {/if}
    {/if}
  {/await}
{/key}
