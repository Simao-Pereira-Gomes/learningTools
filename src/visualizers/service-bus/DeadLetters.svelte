<!-- Looks at the dead-letter queue without taking anything from it. Neither part takes room in the layout. -->
<script lang="ts">
  import type { DeadLetter } from '../../blocks/queue'

  let { messages }: { messages: DeadLetter[] } = $props()
</script>

<button class="open" popovertarget="dead-letters">Inspect dead-letter queue ({messages.length})</button>

<div id="dead-letters" popover role="dialog" aria-labelledby="dead-letters-title">
  <h2 id="dead-letters-title">Dead-letter queue</h2>
  {#if messages.length === 0}
    <p>No dead-lettered messages.</p>
  {/if}
  <ul>
    {#each messages as { id, body, deliveryCount, reason, description } (id)}
      <li>
        <h3>{id}</h3>
        <dl>
          <dt>Body</dt>
          <dd>{body}</dd>
          <dt>Delivery count</dt>
          <dd>{deliveryCount}</dd>
          <dt>Dead-letter reason</dt>
          <dd>{reason}</dd>
          <dt>Error description</dt>
          <dd>{description}</dd>
        </dl>
      </li>
    {/each}
  </ul>
  <button popovertarget="dead-letters" popovertargetaction="hide">Close</button>
</div>

<style>
  /* In the corner of the diagram, beside the dead-letter queue. */
  .open {
    position: absolute;
    top: 0.75rem;
    left: 0;
    max-width: 12rem;
  }

  [popover] {
    max-width: min(30rem, 90vw);
    max-height: 80vh;
    overflow-y: auto;
    padding: 0 1rem 1rem;
    border: 2px solid var(--border);
    border-radius: 0.6rem;
    background: var(--surface);
    color: var(--text);
  }

  ul {
    padding: 0;
    list-style: none;
  }

  dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.25rem 1rem;
  }

  dt {
    font-weight: 600;
  }

  dd {
    margin: 0;
  }
</style>
