<!-- Looks at the dead-letter queue without taking anything from it. -->
<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { DEAD_LETTER_AT, DEAD_LETTER_BOX } from "./layout";
  import type { DeadLetter } from "./queue";

  let { messages }: { messages: DeadLetter[] } = $props();
</script>

<!-- The dead-letter queue on the diagram, which is also how to look inside it. -->
<foreignObject
  x={DEAD_LETTER_AT.x - DEAD_LETTER_BOX.width / 2}
  y={DEAD_LETTER_AT.y - DEAD_LETTER_BOX.height / 2}
  width={DEAD_LETTER_BOX.width}
  height={DEAD_LETTER_BOX.height}
>
  <button
    class="box-border flex h-full w-full flex-col items-center rounded-2xl border-2 border-dashed border-destructive bg-destructive/5 pt-1 text-destructive hover:bg-destructive/15"
    popovertarget="dead-letters"
    aria-label="Inspect dead-letter queue ({messages.length})"
    title="Inspect the dead-letter queue"
  >
    <span class="text-[17px] font-semibold">Dead-letter queue</span>
  </button>
</foreignObject>

<!-- A popover is shown over the page, but must be in HTML to be laid out. -->
<foreignObject width="1" height="1" class="overflow-visible">
  <div
    id="dead-letters"
    popover
    role="dialog"
    aria-labelledby="dead-letters-title"
  >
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
    <Button
      variant="outline"
      popovertarget="dead-letters"
      popovertargetaction="hide"
    >
      Close
    </Button>
  </div>
</foreignObject>

<style>
  [popover] {
    margin: auto;
    max-width: min(30rem, 90vw);
    max-height: 80vh;
    overflow-y: auto;
    padding: 0 1rem 1rem;
    border: 2px solid var(--border);
    border-radius: 0.6rem;
    background: var(--card);
    color: var(--foreground);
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
