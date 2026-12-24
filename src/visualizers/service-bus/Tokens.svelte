<!-- The Messages of a diagram. Each glides to wherever it should be now, so that none jumps. -->
<script lang="ts">
  import { untrack } from "svelte";
  import { prefersReducedMotion, Spring } from "svelte/motion";
  import { scale } from "svelte/transition";
  import type { Token } from "./tokens";

  let { tokens }: { tokens: Token[] } = $props();

  const COLOUR = {
    moving: "var(--primary)",
    waiting: "var(--primary)",
    locked: "var(--warn)",
    completed: "var(--ok)",
    dead: "var(--destructive)",
  };

  // An attachment, so that each element keeps a spring of its own.
  function glide(to: () => { x: number; y: number }) {
    return (node: SVGGElement) => {
      const spring = new Spring(untrack(to), {
        stiffness: 0.16,
        damping: 0.75,
      });
      $effect(() => {
        void spring.set(to(), { instant: prefersReducedMotion.current });
      });
      $effect(() => {
        node.setAttribute(
          "transform",
          `translate(${spring.current.x} ${spring.current.y})`
        );
      });
    };
  }
</script>

{#each tokens as token (token.key)}
  <g
    role="img"
    aria-label={token.label}
    {@attach glide(() => ({ x: token.x, y: token.y }))}
  >
    <g
      transition:scale={{
        start: 0.3,
        duration: prefersReducedMotion.current ? 0 : 220,
      }}
      style="color:{COLOUR[token.phase]}"
    >
      <!-- The room it takes: no other Message is drawn inside it. -->
      <circle r="23" fill="none" />
      <rect x="-27" y="-20" width="54" height="40" rx="7" />
      <path d="M-25 -18 L0 1 L25 -18" />
      <text y="12">{token.text.replace("msg-", "#")}</text>
      {#if token.lock !== undefined}
        <line x1="-22" x2={-22 + 44 * token.lock} y1="17" y2="17" />
      {/if}
      {#if token.deliveries}
        <circle class="badge" cx="26" cy="-19" r="11" />
        <text class="count" x="26" y="-15">×{token.deliveries}</text>
      {/if}
    </g>
  </g>
{/each}

<style>
  /* Clicks go through to what is underneath, such as the dead-letter queue. */
  g {
    pointer-events: none;
  }

  rect {
    fill: var(--card);
    stroke: currentColor;
    stroke-width: 2;
    transition: stroke 0.3s;
  }

  path {
    fill: none;
    stroke: currentColor;
    stroke-opacity: 0.4;
  }

  line {
    stroke: currentColor;
    stroke-width: 3;
    stroke-linecap: round;
  }

  text {
    fill: var(--foreground);
    text-anchor: middle;
    font-size: 15px;
    font-weight: 700;
  }

  .badge {
    fill: var(--destructive);
  }

  .count {
    fill: var(--background);
    font-size: 11px;
  }
</style>
