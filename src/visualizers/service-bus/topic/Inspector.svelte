<!-- The properties of a Message: what filters act on. -->
<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import type { State } from "./rules";

  let { state: current }: { state: State } = $props();

  let chosen = $state<string>();
  // Stepping back can remove the Message that was being inspected.
  const message = $derived(chosen ? current.published[chosen] : undefined);
  const holders = $derived(
    current.subscriptions
      .filter((s) => s.queue.waiting.some((m) => m.id === chosen))
      .map((s) => s.name)
  );
</script>

{#if Object.keys(current.published).length > 0}
  <div class="messages">
    {#each Object.keys(current.published) as id (id)}
      <Button
        variant="outline"
        size="sm"
        class={id === chosen ? "border-primary font-semibold" : ""}
        popovertarget="inspector"
        popovertargetaction="show"
        aria-pressed={id === chosen}
        onclick={() => (chosen = id)}
      >
        Inspect {id}
      </Button>
    {/each}
  </div>
{/if}

<!-- Over the side of the page, so that the diagram stays where it is. -->
<div
  id="inspector"
  popover
  role="dialog"
  aria-label={message ? `Message ${message.messageId}` : "Message"}
>
  {#if message}
    <section aria-label="Message {message.messageId}">
      <h2>Message {message.messageId}</h2>
      <h3>System properties</h3>
      <dl>
        <dt>MessageId</dt>
        <dd>{message.messageId}</dd>
        <dt>Subject (Label)</dt>
        <dd>{message.subject}</dd>
        <dt>ContentType</dt>
        <dd>{message.contentType}</dd>
        <dt>SequenceNumber</dt>
        <dd>{message.sequenceNumber}</dd>
        <dt>EnqueuedTimeUtc</dt>
        <dd>{(message.enqueuedAt / 1000).toFixed(1)}s into the run</dd>
      </dl>
      <h3>Application properties</h3>
      <dl>
        {#each Object.entries(message.properties) as [name, value] (name)}
          <dt>{name}</dt>
          <dd>{JSON.stringify(value)}</dd>
        {:else}
          <dt>None</dt>
        {/each}
      </dl>
      <dl>
        <dt>Copies held by</dt>
        <dd>{holders.join(", ") || "no subscription"}</dd>
      </dl>
    </section>
  {/if}
  <Button
    variant="outline"
    popovertarget="inspector"
    popovertargetaction="hide"
  >
    Close
  </Button>
</div>

<style>
  [popover] {
    position: fixed;
    inset: 1rem 1rem auto auto;
    margin: 0;
    width: min(24rem, 90vw);
    max-height: calc(100vh - 2rem);
    box-sizing: border-box;
    overflow-y: auto;
    padding: 0 1rem 1rem;
    border: 2px solid var(--border);
    border-radius: 0.6rem;
    background: var(--card);
    color: var(--foreground);
  }

  .messages {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    max-height: 8rem;
    overflow-y: auto;
    padding-bottom: 0.5rem;
  }

  dl {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 0.25rem 1rem;
  }

  dt {
    font-weight: 600;
  }

  dd {
    margin: 0;
    overflow-wrap: anywhere;
  }
</style>
