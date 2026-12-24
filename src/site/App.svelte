<script lang="ts">
  import { visualizers } from './registry'
  import ThemeSwitch from './ThemeSwitch.svelte'
  import VisualizerList from './VisualizerList.svelte'

  // The route is the first segment after `#/`. Anything after it belongs to the Visualizer.
  const route = () => location.hash.replace(/^#\/?/, '').split(/[/?]/)[0]

  let id = $state(route())
  const current = $derived(visualizers.find((v) => v.id === id))
</script>

<svelte:window onhashchange={() => (id = route())} />

<ThemeSwitch />

{#if current}
  {#key current.id}
    <current.component />
  {/key}
{:else}
  <VisualizerList {visualizers} />
{/if}
