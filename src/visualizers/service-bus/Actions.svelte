<!-- What the viewer does most to the Queue; the rest waits behind “More”. A Consumer’s own are on the Consumer. -->
<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { BAD_BODY, MAX_CONSUMERS, type Action, type State } from "./rules";

  let {
    state: current,
    perform,
  }: { state: State; perform: (action: Action) => void } = $props();
  const newest = $derived(current.consumers.filter((c) => !c.stopping).at(-1));
  let more = $state(false);
</script>

<Button onclick={() => perform({ type: "send", body: "New order" })}>
  Send message
</Button>
<Button variant="ghost" aria-expanded={more} onclick={() => (more = !more)}>
  {more ? "Less" : "More…"}
</Button>
{#if more}
  <Button
    variant="outline"
    onclick={() => perform({ type: "send", body: BAD_BODY })}
  >
    Send bad message
  </Button>
  <Button
    variant="outline"
    aria-label="Add consumer"
    disabled={current.consumers.length >= MAX_CONSUMERS}
    onclick={() => perform({ type: "addConsumer" })}
  >
    + Consumer
  </Button>
  <Button
    variant="outline"
    aria-label="Remove consumer"
    disabled={!newest}
    onclick={() => perform({ type: "removeConsumer", consumerId: newest!.id })}
  >
    − Consumer
  </Button>
{/if}
