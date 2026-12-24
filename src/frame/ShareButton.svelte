<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { fileFor, MAX_LINK_LENGTH } from "./shareLink";

  let { share }: { share: () => Promise<string> } = $props();

  let link = $state("");
  let copied = $state(false);

  const file = $derived(
    link.length > MAX_LINK_LENGTH ? fileFor(link) : undefined
  );

  async function onclick() {
    copied = false;
    link = await share();
    if (link.length > MAX_LINK_LENGTH) return;
    // Not allowed everywhere. The link is on screen to be copied by hand.
    copied = await navigator.clipboard?.writeText(link).then(
      () => true,
      () => false
    );
  }
</script>

<Button variant="outline" {onclick}>Share</Button>
{#if file}
  <span class="self-center">
    Too long for a link.
    <a href="data:text/plain,{file.contents}" download={file.name}>
      Download run file
    </a>
  </span>
{:else if link}
  <label class="self-center">
    Share link
    <input
      class="w-64"
      readonly
      value={link}
      onfocus={(event) => event.currentTarget.select()}
    />
  </label>
  <span class="self-center text-ok" role="status">
    {copied ? "Copied" : ""}
  </span>
{/if}
