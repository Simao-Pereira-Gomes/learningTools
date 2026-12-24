<!-- What a viewer sees instead of a Run that cannot be opened. -->
<script lang="ts">
  interface Props {
    what: 'link' | 'file'
    freshHref?: string
    onfresh?: () => void
    /** To keep what was already on screen. */
    ondismiss?: () => void
  }

  let { what, freshHref = '#/', onfresh, ondismiss }: Props = $props()

  function follow(event: MouseEvent) {
    if (!onfresh) return
    event.preventDefault()
    onfresh()
  }
</script>

<div role="alert">
  <p>This {what} is damaged or incomplete, so there is nothing to replay. Ask for it to be sent again.</p>
  <a href={freshHref} onclick={follow}>Start fresh</a>
  {#if ondismiss}
    <button onclick={ondismiss}>Dismiss</button>
  {/if}
</div>

<style>
  div {
    max-width: 40rem;
    margin: 4.5rem auto 1rem;
    padding: 0 1rem 1rem;
    border: 2px solid var(--accent);
    border-radius: 0.6rem;
    background: var(--surface);
  }

  button {
    margin-left: 1rem;
  }
</style>
