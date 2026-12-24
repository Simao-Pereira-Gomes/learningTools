<script lang="ts">
  import type { Guide } from "./guide";

  let { scenario }: { scenario: Guide<unknown> } = $props();
</script>

<h3>Service Bus terms</h3>
<dl>
  {#each scenario.terms as { term, concept } (term)}
    <dt class="font-semibold">{term}</dt>
    <dd class="mb-1 text-muted-foreground">General concept: {concept}</dd>
  {/each}
</dl>
<h3>Simplification note</h3>
<p class="text-muted-foreground">{scenario.simplification}</p>
