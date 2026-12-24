<!-- Picks the Scenario named by the URL. Each one is a Run of its own. -->
<script lang="ts">
  import { findScenario, sandbox } from './scenarios'
  import ServiceBus from './ServiceBus.svelte'
  import { findTopicScenario } from './topic/scenarios'
  import Topic from './topic/Topic.svelte'

  // The segment after `#/service-bus/`. Anything unknown opens the Sandbox.
  const segment = () => location.hash.replace(/^#\/?/, '').split('?')[0].split('/')[1]
  const fromUrl = () => {
    const id = segment()
    const topic = findTopicScenario(id)
    return topic ? { topic } : { queue: findScenario(id) ?? sandbox }
  }

  let chosen = $state.raw(fromUrl())
</script>

<svelte:window onhashchange={() => (chosen = fromUrl())} />

{#key (chosen.topic ?? chosen.queue).id}
  {#if chosen.topic}
    <Topic scenario={chosen.topic} />
  {:else}
    <ServiceBus scenario={chosen.queue} />
  {/if}
{/key}
