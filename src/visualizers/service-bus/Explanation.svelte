<!-- The guide to a Scenario: what it shows and what to try. -->
<script lang="ts">
  import type { Guide } from "./guide";

  let { scenario }: { scenario: Guide<unknown> } = $props();
</script>

<h2>{scenario.title}</h2>
<p class="text-muted-foreground">{scenario.explanation}</p>
{#if scenario.steps.length > 0}
  <ol class="mt-3 list-none space-y-2">
    {#each scenario.steps as step, index (step)}
      <li class="flex gap-2">
        <span
          class="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-[0.75rem] font-bold text-primary-foreground"
          aria-hidden="true"
        >
          {index + 1}
        </span>
        {step}
      </li>
    {/each}
  </ol>
{/if}
