<script lang="ts">
  interface Props {
    playback: { playing: boolean; play(): void; pause(): void }
  }

  let { playback }: Props = $props()
</script>

{#if playback.playing}
  <button onclick={() => playback.pause()}>Pause</button>
{:else}
  <button onclick={() => playback.play()}>Play</button>
{/if}
