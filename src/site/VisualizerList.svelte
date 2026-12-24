<script lang="ts">
  import type { VisualizerEntry } from '../visualizers/types'

  let { visualizers }: { visualizers: VisualizerEntry[] } = $props()
</script>

<main>
  <h1>learningTools</h1>
  <p>Interactive visualizers that explain how developer tools and patterns work.</p>
  <ul>
    {#each visualizers as visualizer (visualizer.id)}
      <li>
        <a href="#/{visualizer.id}">{visualizer.title}</a>
        <p>{visualizer.summary}</p>
      </li>
    {/each}
  </ul>
</main>

<style>
  main {
    max-width: 40rem;
    margin: 0 auto;
    padding: 2rem 1rem;
  }
</style>
