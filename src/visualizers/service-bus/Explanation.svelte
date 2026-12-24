<script lang="ts">
  import type { Guide } from './guide'
  import { hrefFor } from './id'
  import { queuePages } from './scenarios'
  import { topicPages } from './topic/scenarios'

  let { scenario }: { scenario: Guide<unknown> } = $props()
</script>

<nav aria-label="Sandboxes and scenarios">
  {#each [...queuePages, ...topicPages] as { id, name } (id)}
    <a href={hrefFor(id)} aria-current={id === scenario.id ? 'page' : undefined}>{name}</a>
  {/each}
</nav>

<h2>{scenario.title}</h2>
<p>{scenario.explanation}</p>
{#if scenario.steps.length > 0}
  <h3>Try it</h3>
  <ol>
    {#each scenario.steps as step (step)}
      <li>{step}</li>
    {/each}
  </ol>
{/if}
<h3>Service Bus terms</h3>
<dl>
  {#each scenario.terms as { term, concept } (term)}
    <dt>{term}</dt>
    <dd>General concept: {concept}</dd>
  {/each}
</dl>
<h3>Simplification note</h3>
<p>{scenario.simplification}</p>

<style>
  nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    padding-top: 1rem;
  }

  [aria-current] {
    font-weight: 600;
    text-decoration: none;
  }

  dt {
    font-weight: 600;
  }

  dd {
    margin: 0 0 0.25rem;
  }
</style>
