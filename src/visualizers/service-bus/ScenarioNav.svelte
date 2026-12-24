<!-- Picks a Sandbox or Scenario: step through them in order, or open the menu of all of them. -->
<script lang="ts">
  import { hrefFor } from "./id";
  import { queuePages } from "./scenarios";
  import { topicPages } from "./topic/scenarios";

  let { current }: { current: string } = $props();

  const groups = [
    { kind: "Queue", pages: queuePages },
    { kind: "Topic", pages: topicPages },
  ];
  const all = [...queuePages, ...topicPages];
  const index = $derived(all.findIndex((p) => p.id === current));
  const group = $derived(
    groups.find((g) => g.pages.some((p) => p.id === current))!
  );
  const go = (id: string) => (location.hash = hrefFor(id));
  let menu = $state<HTMLElement>();
</script>

<nav class="flex items-center gap-1" aria-label="Sandboxes and scenarios">
  <button
    class="rounded-md border px-2 py-0.5 disabled:opacity-30"
    aria-label="Previous scenario"
    disabled={index <= 0}
    onclick={() => go(all[index - 1].id)}
  >
    ‹
  </button>
  <button
    class="rounded-md border bg-card px-3 py-0.5 text-[0.9rem] font-semibold"
    popovertarget="chapters"
  >
    {group.kind}: {all[index]?.name} ▾
  </button>
  <button
    class="rounded-md border px-2 py-0.5 disabled:opacity-30"
    aria-label="Next scenario"
    disabled={index >= all.length - 1}
    onclick={() => go(all[index + 1].id)}
  >
    ›
  </button>
  <span class="ml-1 text-[0.75rem] text-muted-foreground">
    {index + 1} of {all.length}
  </span>

  <div
    id="chapters"
    popover
    bind:this={menu}
    class="m-auto w-[min(56rem,92vw)] rounded-2xl border bg-card p-5 text-foreground shadow-2xl backdrop:bg-black/60"
  >
    {#each groups as { kind, pages } (kind)}
      <h3 class="mt-2 mb-2 font-semibold">{kind}s</h3>
      <div class="grid grid-cols-3 gap-3">
        {#each pages as { id, name, explanation } (id)}
          <a
            class="rounded-xl border p-3 text-foreground no-underline hover:border-primary aria-[current=page]:border-2 aria-[current=page]:border-primary"
            href={hrefFor(id)}
            onclick={() => menu?.hidePopover()}
            aria-current={id === current ? "page" : undefined}
            aria-label={name}
            aria-describedby="about-{id}"
          >
            <strong>{name}</strong>
            <span
              id="about-{id}"
              class="mt-1 line-clamp-3 text-[0.8rem] text-muted-foreground"
            >
              {explanation}
            </span>
          </a>
        {/each}
      </div>
    {/each}
  </div>
</nav>
