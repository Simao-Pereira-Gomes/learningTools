<!-- Picks the Scenario named by the URL, or by the Share link in it. Each one is a Run of its own. -->
<script lang="ts">
  import type { SharedRun } from '../../engine'
  import { sharedRunInUrl } from '../../frame/shareLink'
  import type { Action } from './rules'
  import { findScenario, sandbox } from './scenarios'
  import ServiceBus from './ServiceBus.svelte'
  import type { Action as TopicAction } from './topic/rules'
  import { findTopicScenario } from './topic/scenarios'
  import Topic from './topic/Topic.svelte'

  const fromUrl = () => ({
    url: location.hash,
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

  let page = $state.raw(fromUrl())
</script>

<svelte:window onhashchange={() => (page = fromUrl())} />

{#key page.url}
  {#await page.shared then shared}
    {const chosen = $derived(choose(page.id, shared))}
    {#if chosen.topic}
      <Topic scenario={chosen.topic} shared={chosen.shared} />
    {:else}
      <ServiceBus scenario={chosen.queue} shared={chosen.shared} />
    {/if}
  {/await}
{/key}
