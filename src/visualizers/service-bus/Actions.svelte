<!-- What the viewer can do to the Queue. What can be done to a Consumer is on the Consumer. -->
<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { BAD_BODY, MAX_CONSUMERS, type Action, type State } from "./rules";

  let { state, perform }: { state: State; perform: (action: Action) => void } =
    $props();

  const newest = $derived(state.consumers.filter((c) => !c.stopping).at(-1));
</script>

<div class="flex basis-full flex-wrap items-center gap-1.5">
  <Button onclick={() => perform({ type: "send", body: "New order" })}>
    Send message
  </Button>
  <Button
    variant="outline"
    onclick={() => perform({ type: "send", body: BAD_BODY })}
  >
    Send bad message
  </Button>
  <Button
    variant="outline"
    aria-label="Add consumer"
    disabled={state.consumers.length >= MAX_CONSUMERS}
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
</div>
