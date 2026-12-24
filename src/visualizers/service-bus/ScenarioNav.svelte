<script lang="ts">
  import { hrefFor } from "./id";
  import { queuePages } from "./scenarios";
  import { topicPages } from "./topic/scenarios";

  let { current }: { current: string } = $props();
</script>

<nav class="flex flex-wrap gap-1" aria-label="Sandboxes and scenarios">
  {#each [...queuePages, ...topicPages] as { id, name } (id)}
    <a
      class="rounded-full bg-secondary px-2.5 py-0.5 text-[0.78rem] whitespace-nowrap text-secondary-foreground no-underline aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
      href={hrefFor(id)}
      aria-current={id === current ? "page" : undefined}
    >
      {name}
    </a>
  {/each}
</nav>
