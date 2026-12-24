<!-- Picks the Scenario named by the URL. Each one is a Run of its own. -->
<script lang="ts">
  import { findScenario, sandbox } from './scenarios'
  import ServiceBus from './ServiceBus.svelte'

  // The segment after `#/service-bus/`. Anything unknown opens the Sandbox.
  const fromUrl = () => findScenario(location.hash.replace(/^#\/?/, '').split('?')[0].split('/')[1]) ?? sandbox

  let scenario = $state.raw(fromUrl())
</script>

<svelte:window onhashchange={() => (scenario = fromUrl())} />

{#key scenario.id}
  <ServiceBus {scenario} />
{/key}
