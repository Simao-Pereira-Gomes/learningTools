<script lang="ts">
  interface Props {
    playback: {
      playing: boolean
      speed: number
      play(): void
      pause(): void
      stepForward(): void
      stepBack(): void
      rewind(): void
      reset(): void
    }
  }

  let { playback }: Props = $props()

  const speeds = [0.25, 0.5, 1, 2, 4, 10]
</script>

<button onclick={() => playback.rewind()}>Rewind</button>
<button onclick={() => playback.stepBack()}>Step back</button>
{#if playback.playing}
  <button onclick={() => playback.pause()}>Pause</button>
{:else}
  <button onclick={() => playback.play()}>Play</button>
{/if}
<button onclick={() => playback.stepForward()}>Step forward</button>
<button onclick={() => playback.reset()}>Reset</button>
<label>
  Speed
  <select bind:value={() => playback.speed, (value) => (playback.speed = value)}>
    {#each speeds as speed (speed)}
      <option value={speed}>{speed}×</option>
    {/each}
  </select>
</label>

<style>
  select {
    font: inherit;
    padding: 0.4rem;
    border: 1px solid var(--border);
    border-radius: 0.4rem;
    background: var(--surface);
    color: inherit;
  }

  label {
    align-self: center;
  }
</style>
