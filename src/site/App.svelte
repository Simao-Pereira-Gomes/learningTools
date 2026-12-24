<script lang="ts">
  import DamagedShare from '../frame/DamagedShare.svelte'
  import OpenRunFile from '../frame/OpenRunFile.svelte'
  import { visualizers } from './registry'
  import ThemeSwitch from './ThemeSwitch.svelte'
  import VisualizerList from './VisualizerList.svelte'

  // The route is the first segment after `#/`. Anything after it belongs to the Visualizer.
  const route = () => location.hash.replace(/^#\/?/, '').split(/[/?]/)[0]

  let id = $state(route())
  const current = $derived(visualizers.find((v) => v.id === id))

  let damagedFile = $state(false)
  // Raised to make a new instance of the current page.
  let restarts = $state(0)

  function startFresh() {
    damagedFile = false
    // Drops any Run held in the URL. The new instance reads it.
    location.hash = current ? `#/${current.id}` : '#/'
    restarts++
  }
</script>

<svelte:window onhashchange={() => (id = route())} />

<div class="tools">
  <OpenRunFile visualizers={visualizers.map((v) => v.id)} ondamaged={(damaged) => (damagedFile = damaged)} />
  <ThemeSwitch />
</div>

{#if damagedFile}
  <DamagedShare what="file" onfresh={startFresh} ondismiss={() => (damagedFile = false)} />
{/if}

{#if current}
  {#key `${current.id} ${restarts}`}
    <current.component />
  {/key}
{:else}
  <VisualizerList {visualizers} />
{/if}

<style>
  .tools {
    position: absolute;
    top: 1rem;
    right: 1rem;
    display: flex;
    gap: 0.5rem;
  }
</style>
