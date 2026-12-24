<script lang="ts">
  import { fileFor, MAX_LINK_LENGTH } from './shareLink'

  let { share }: { share: () => Promise<string> } = $props()

  let link = $state('')
  let copied = $state(false)

  const file = $derived(link.length > MAX_LINK_LENGTH ? fileFor(link) : undefined)

  async function onclick() {
    copied = false
    link = await share()
    if (link.length > MAX_LINK_LENGTH) return
    // Not allowed everywhere. The link is on screen to be copied by hand.
    copied = await navigator.clipboard?.writeText(link).then(
      () => true,
      () => false,
    )
  }
</script>

<button {onclick}>Share</button>
{#if file}
  <span>
    Too long for a link.
    <a href="data:text/plain,{file.contents}" download={file.name}>Download run file</a>
  </span>
{:else if link}
  <label>
    Share link
    <input readonly value={link} onfocus={(event) => event.currentTarget.select()} />
  </label>
  <span role="status">{copied ? 'Copied' : ''}</span>
{/if}

<style>
  input {
    font: inherit;
    width: 16rem;
    padding: 0.4rem;
    border: 1px solid var(--border);
    border-radius: 0.4rem;
    background: var(--surface);
    color: inherit;
  }

  label,
  span {
    align-self: center;
  }
</style>
