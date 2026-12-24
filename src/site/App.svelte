<script lang="ts">
  import { setContext, untrack } from "svelte";
  import { SITE_MENU, type SiteMenu } from "../frame/siteMenu";
  import DamagedShare from "../frame/DamagedShare.svelte";
  import OpenRunFile from "../frame/OpenRunFile.svelte";
  import { visualizers } from "./registry";
  import ThemeSwitch from "./ThemeSwitch.svelte";
  import VisualizerList from "./VisualizerList.svelte";

  // The route is the first segment after `#/`. Anything after it belongs to the Visualizer.
  const route = () => location.hash.replace(/^#\/?/, "").split(/[/?]/)[0];

  let id = $state(route());
  const current = $derived(visualizers.find((v) => v.id === id));

  let damagedFile = $state(false);
  // Raised to make a new instance of the current page.
  let restarts = $state(0);

  // A page with a settings menu takes these into it; elsewhere they sit in the corner.
  let claims = $state(0);
  setContext<SiteMenu>(SITE_MENU, {
    get items() {
      return siteItems;
    },
    claim() {
      untrack(() => claims++);
      return () => untrack(() => claims--);
    },
  });

  function startFresh() {
    damagedFile = false;
    // Drops any Run held in the URL. The new instance reads it.
    location.hash = current ? `#/${current.id}` : "#/";
    restarts++;
  }
</script>

<svelte:window onhashchange={() => (id = route())} />

{#snippet siteItems(row: boolean = true)}
  <ThemeSwitch {row} />
  <OpenRunFile
    {row}
    visualizers={visualizers.map((v) => v.id)}
    ondamaged={(damaged) => (damagedFile = damaged)}
  />
{/snippet}

{#if claims === 0}
  <div class="absolute top-3 right-4 flex gap-1.5">
    {@render siteItems(false)}
  </div>
{/if}

{#if damagedFile}
  <DamagedShare
    what="file"
    onfresh={startFresh}
    ondismiss={() => (damagedFile = false)}
  />
{/if}

{#if current}
  {#key `${current.id} ${restarts}`}
    <current.component />
  {/key}
{:else}
  <VisualizerList {visualizers} />
{/if}
