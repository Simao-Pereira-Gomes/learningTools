<script lang="ts">
  import type { VisualizerEntry } from "../visualizers/types";

  let { visualizers }: { visualizers: VisualizerEntry[] } = $props();
</script>

<main class="mx-auto max-w-2xl px-4 py-16">
  <h1>learningTools</h1>
  <p class="mt-2 text-muted-foreground">
    Interactive visualizers that explain how developer tools and patterns work.
  </p>
  <ul class="mt-8 grid gap-3">
    {#each visualizers as visualizer (visualizer.id)}
      <li class="rounded-xl border bg-card p-4">
        <a class="text-[1.2rem] font-semibold" href="#/{visualizer.id}">
          {visualizer.title}
        </a>
        <p class="mt-1 text-muted-foreground">{visualizer.summary}</p>
      </li>
    {/each}
  </ul>
</main>
