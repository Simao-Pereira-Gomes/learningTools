<!-- Picks the Scenario named by the URL, or by the Share link in it. Each one is a Run of its own. -->
<script lang="ts">
  import { sharedRunInUrl } from '../../frame/shareLink'
  import type { Action } from './rules'
  import { findScenario, sandbox } from './scenarios'
  import ServiceBus from './ServiceBus.svelte'

  // The segment after `#/service-bus/`. Anything unknown opens the Sandbox.
  const scenarioNamed = (id: string | undefined) => findScenario(id ?? '') ?? sandbox

  const fromUrl = () => ({
    url: location.hash,
    scenario: scenarioNamed(location.hash.replace(/^#\/?/, '').split('?')[0].split('/')[1]),
    shared: sharedRunInUrl<Action>(),
  })

  let page = $state.raw(fromUrl())
</script>

<svelte:window onhashchange={() => (page = fromUrl())} />

{#key page.url}
  {#await page.shared then shared}
    <ServiceBus scenario={shared ? scenarioNamed(shared.scenario) : page.scenario} {shared} />
  {/await}
{/key}
