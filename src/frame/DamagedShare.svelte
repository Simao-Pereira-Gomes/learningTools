<!-- What a viewer sees instead of a Run that cannot be opened. -->
<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  interface Props {
    what: "link" | "file";
    freshHref?: string;
    onfresh?: () => void;
    /** To keep what was already on screen. */
    ondismiss?: () => void;
  }

  let { what, freshHref = "#/", onfresh, ondismiss }: Props = $props();

  function follow(event: MouseEvent) {
    if (!onfresh) return;
    event.preventDefault();
    onfresh();
  }
</script>

<div
  role="alert"
  class="mx-auto mt-20 mb-4 max-w-2xl rounded-xl border-2 border-primary bg-card p-4"
>
  <p>
    This {what} is damaged or incomplete, so there is nothing to replay. Ask for it
    to be sent again.
  </p>
  <a href={freshHref} onclick={follow}>Start fresh</a>
  {#if ondismiss}
    <Button variant="outline" class="ml-4" onclick={ondismiss}>Dismiss</Button>
  {/if}
</div>
