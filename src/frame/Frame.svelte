<!-- The layout every Visualizer shares, on one screen: diagram and controls, with guide, events and notes at the side. -->
<script lang="ts">
  import * as Card from "$lib/components/ui/card";
  import * as Tabs from "$lib/components/ui/tabs";
  import type { ComponentProps, Snippet } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { fly } from "svelte/transition";
  import type { LoggedEvent } from "../engine";
  import { Button } from "$lib/components/ui/button";
  import EventLog from "./EventLog.svelte";
  import { chooseHistory, historyChosen } from "./historyChoice";
  import PlaybackControls from "./PlaybackControls.svelte";
  import ShareButton from "./ShareButton.svelte";

  interface Props {
    title: string;
    playback: ComponentProps<typeof PlaybackControls>["playback"] & {
      current: { events: LoggedEvent[]; moment: number };
      differsFromShared: boolean;
    };
    describe: (event: LoggedEvent) => string;
    /** Makes a Share link to what is on screen. */
    share: () => Promise<string>;
    /** Links to the other pages of the Visualizer. */
    nav: Snippet;
    diagram: Snippet;
    actions: Snippet;
    explanation: Snippet;
    notes: Snippet;
    /** What has happened over time, which the viewer can show under the diagram. */
    history?: Snippet;
  }

  let {
    title,
    playback,
    describe,
    share,
    nav,
    diagram,
    actions,
    explanation,
    notes,
    history,
  }: Props = $props();

  const latest = $derived(playback.current.events.at(-1));
  let tab = $state("guide");

  let historyShown = $state(historyChosen());
  function toggleHistory() {
    historyShown = !historyShown;
    chooseHistory(historyShown);
  }
</script>

<main class="flex h-dvh min-h-[36rem] flex-col gap-3 px-4 py-3">
  <!-- The room on the right is for the site's buttons. -->
  <header class="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1 pr-28">
    <a
      href="#/"
      class="text-muted-foreground no-underline hover:text-foreground"
      aria-label="All visualizers"
    >
      ←
    </a>
    <h1 class="text-[1.15rem]!">{title}</h1>
    {@render nav()}
    {#if playback.differsFromShared}
      <p
        role="alert"
        class="basis-full rounded-lg border-2 border-primary px-4 py-1"
      >
        This replay differs from what was shared, because the simulation has
        changed since the link was made.
      </p>
    {/if}
  </header>

  <div
    class="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_clamp(15rem,24vw,20rem)] gap-3"
  >
    <div class="flex min-h-0 min-w-0 flex-col gap-2">
      <Card.Root class="min-h-0 flex-1 gap-1 overflow-visible px-3 py-2">
        <!-- The latest event, large enough for the back of the room. The event log says it too. -->
        <div class="h-6 shrink-0 text-center" aria-hidden="true">
          {#key playback.current.events.length}
            <p
              class="truncate text-[1.1rem] leading-6 font-semibold text-primary"
              data-testid="headline"
              in:fly={{
                y: 8,
                duration: prefersReducedMotion.current ? 0 : 250,
              }}
            >
              {latest ? describe(latest) : ""}
            </p>
          {/key}
        </div>
        <section class="min-h-0 flex-1" aria-label="Diagram">
          {@render diagram()}
        </section>
        <section
          class="flex shrink-0 flex-wrap items-center gap-2 border-t pt-2"
          aria-label="Controls"
        >
          <PlaybackControls {playback} />
          <ShareButton {share} />
          {#if history}
            <Button
              variant="outline"
              class={historyShown ? "border-primary" : ""}
              aria-pressed={historyShown}
              title="Show or hide how each message has fared over time"
              onclick={toggleHistory}
            >
              Lifelines
            </Button>
          {/if}
          <!-- On rows of their own, under the playback. -->
          <div class="flex basis-full flex-wrap items-stretch gap-2">
            {@render actions()}
          </div>
        </section>
      </Card.Root>
      {#if historyShown}
        {@render history?.()}
      {/if}
    </div>

    <aside class="min-h-0 text-[0.85rem]">
      <Card.Root class="h-full px-3 py-2">
        <Tabs.Root bind:value={tab} class="flex min-h-0 flex-1 flex-col">
          <Tabs.List class="w-full shrink-0">
            <Tabs.Trigger value="guide">Guide</Tabs.Trigger>
            <Tabs.Trigger value="events">
              Events ({playback.current.events.length})
            </Tabs.Trigger>
            <Tabs.Trigger value="notes">Notes</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="guide" class="min-h-0 overflow-y-auto">
            <section aria-label="Explanation">{@render explanation()}</section>
          </Tabs.Content>
          <Tabs.Content value="events" class="flex min-h-0 flex-col">
            <EventLog
              events={playback.current.events}
              {describe}
              shown={tab === "events"}
            />
          </Tabs.Content>
          <Tabs.Content value="notes" class="min-h-0 overflow-y-auto">
            <section aria-label="Explanation">{@render notes()}</section>
          </Tabs.Content>
        </Tabs.Root>
      </Card.Root>
    </aside>
  </div>
</main>
