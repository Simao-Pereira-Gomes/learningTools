<script lang="ts">
  import { Button } from "$lib/components/ui/button";

  import Icon from "./Icon.svelte";

  interface Props {
    playback: {
      playing: boolean;
      speed: number;
      current: { moment: number };
      play(): void;
      pause(): void;
      stepForward(): void;
      stepBack(): void;
      rewind(): void;
      reset(): void;
    };
  }

  let { playback }: Props = $props();

  let more = $state(false);

  const speeds = [0.25, 0.5, 1, 2, 4, 10];
</script>

<div class="flex items-center gap-0.5 rounded-full border bg-background p-0.5">
  <Button
    variant="ghost"
    size="icon-sm"
    aria-label="Step back"
    title="Step back"
    onclick={() => playback.stepBack()}
  >
    <Icon name="stepBack" />
  </Button>
  <Button
    size="sm"
    class="w-10 rounded-full"
    aria-label={playback.playing ? "Pause" : "Play"}
    title={playback.playing ? "Pause" : "Play"}
    onclick={() => (playback.playing ? playback.pause() : playback.play())}
  >
    <Icon name={playback.playing ? "pause" : "play"} />
  </Button>
  <Button
    variant="ghost"
    size="icon-sm"
    aria-label="Step forward"
    title="Step forward"
    onclick={() => playback.stepForward()}
  >
    <Icon name="stepForward" />
  </Button>
  <Button
    variant="ghost"
    size="sm"
    aria-expanded={more}
    title="Speed, rewind and reset"
    aria-label="Speed, rewind and reset"
    onclick={() => (more = !more)}
  >
    {playback.speed}×
    <Icon name="more" />
  </Button>
  {#if more}
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Rewind"
      title="Rewind"
      onclick={() => playback.rewind()}
    >
      <Icon name="rewind" />
    </Button>
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Reset"
      title="Reset"
      onclick={() => playback.reset()}
    >
      <Icon name="reset" />
    </Button>
    <div class="flex" role="group" aria-label="Speed">
      {#each speeds as speed (speed)}
        <button
          class="rounded-md px-1 text-[0.75rem] aria-pressed:bg-secondary aria-pressed:font-semibold"
          aria-pressed={playback.speed === speed}
          onclick={() => (playback.speed = speed)}
        >
          {speed}×
        </button>
      {/each}
    </div>
  {/if}
  <span
    class="px-1.5 font-mono text-[0.75rem] text-muted-foreground tabular-nums"
    aria-label="Simulated time"
  >
    {(playback.current.moment / 1000).toFixed(1)}s
  </span>
</div>
