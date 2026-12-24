<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity'
  import { chooseTheme, chosenTheme } from './theme'

  // Follows the system's preference until the viewer chooses.
  const system = new MediaQuery('prefers-color-scheme: dark')
  let chosen = $state(chosenTheme())
  const dark = $derived(chosen ? chosen === 'dark' : system.current)

  function toggle() {
    chosen = dark ? 'light' : 'dark'
    chooseTheme(chosen)
  }
</script>

<button aria-pressed={dark} onclick={toggle}>
  <!-- Our own icon: a half-filled circle. -->
  <svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true">
    <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5" />
    <path d="M8 1.5a6.5 6.5 0 0 1 0 13z" fill="currentColor" />
  </svg>
  Dark theme
</button>

<style>
  button {
    position: absolute;
    top: 1rem;
    right: 1rem;
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }

  button[aria-pressed='true'] {
    border-color: var(--accent);
  }
</style>
