<!-- The layout every Visualizer shares: diagram, controls below, event log and explanation at the side. -->
<script lang="ts">
  import type { ComponentProps, Snippet } from 'svelte'
  import type { LoggedEvent } from '../engine'
  import EventLog from './EventLog.svelte'
  import PlaybackControls from './PlaybackControls.svelte'
  import ShareButton from './ShareButton.svelte'

  interface Props {
    title: string
    playback: ComponentProps<typeof PlaybackControls>['playback'] & {
      current: { events: LoggedEvent[] }
      differsFromShared: boolean
    }
    describe: (event: LoggedEvent) => string
    /** Makes a Share link to what is on screen. */
    share: () => Promise<string>
    diagram: Snippet
    actions: Snippet
    explanation: Snippet
  }

  let { title, playback, describe, share, diagram, actions, explanation }: Props = $props()
</script>

<main>
  <header>
    <a href="#/">All visualizers</a>
    <h1>{title}</h1>
    {#if playback.differsFromShared}
      <p role="alert">
        This replay differs from what was shared, because the simulation has changed since the link was made.
      </p>
    {/if}
  </header>

  <div class="stage">
    <section class="panel" aria-label="Diagram">{@render diagram()}</section>
    <section class="controls" aria-label="Controls">
      <PlaybackControls {playback} />
      <ShareButton {share} />
      {@render actions()}
    </section>
  </div>

  <aside>
    <div class="panel"><EventLog events={playback.current.events} {describe} /></div>
    <section class="panel" aria-label="Explanation">{@render explanation()}</section>
  </aside>
</main>

<style>
  main {
    /* What a diagram may take and still leave the controls on screen. */
    --diagram-height: max(20rem, min(62vh, 100vh - 21rem));
    display: grid;
    grid-template-columns: minmax(0, 1fr) clamp(16rem, 28vw, 22rem);
    gap: 1rem;
    padding: 1rem;
  }

  header {
    grid-column: 1 / -1;
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 1rem;
  }

  h1 {
    margin: 0;
  }

  [role='alert'] {
    flex-basis: 100%;
    margin: 0.5rem 0 0;
    padding: 0.5rem 1rem;
    border: 2px solid var(--accent);
    border-radius: 0.6rem;
  }

  .stage,
  aside {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .panel {
    padding: 0 1rem;
    border: 1px solid var(--border);
    border-radius: 0.6rem;
    background: var(--surface);
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  /* A narrow projector: tighter buttons, for one row fewer. */
  @media (max-width: 1200px) {
    .controls :global(button) {
      padding-inline: 0.6rem;
    }
  }
</style>
