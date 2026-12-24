<!-- One line of the settings menu: a name, and a switch showing whether it is on. -->
<script lang="ts">
  import type { HTMLButtonAttributes } from "svelte/elements";

  let {
    label,
    on,
    ...rest
  }: { label: string; on: boolean } & HTMLButtonAttributes = $props();
</script>

<button
  type="button"
  class="flex h-9 w-full items-center justify-between gap-4 rounded-md px-2 hover:bg-accent"
  {...rest}
>
  {label}
  <span
    class={[
      "flex h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors",
      on ? "justify-end bg-primary" : "justify-start bg-input",
    ]}
    aria-hidden="true"
  >
    <span class="size-4 rounded-full bg-background"></span>
  </span>
</button>
