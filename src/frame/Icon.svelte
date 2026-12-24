<!-- The site's own line icons, all drawn on one grid so that they sit alike beside text. -->
<script lang="ts" module>
  const PATHS = {
    back: "M19 12H5M11 6l-6 6 6 6",
    previous: "M15 6l-6 6 6 6",
    next: "M9 6l6 6-6 6",
    down: "M6 9l6 6 6-6",
    settings: "M4 7h10M18 7h2M4 17h2M10 17h10M16 4.5v5M8 14.5v5",
    play: "M8 5l11 7-11 7z",
    pause: "M9 5v14M15 5v14",
    stepBack: "M17 6l-8 6 8 6zM6 6v12",
    stepForward: "M7 6l8 6-8 6zM18 6v12",
    rewind: "M11 6l-8 6 8 6zM21 6l-8 6 8 6z",
    reset: "M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5",
    more: "M5 12h.01M12 12h.01M19 12h.01",
    check: "M5 12.5l4.5 4.5L19 7.5",
    undo: "M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6",
    slow: "M7 4h10M7 20h10M8 4c0 5 8 5 8 8s-8 3-8 8M16 4c0 5-8 5-8 8s8 3 8 8",
    fast: "M4 6l8 6-8 6zM13 6l8 6-8 6z",
    crash: "M13 3L5 14h6l-1 7 8-11h-6z",
    send: "M4 12h14M13 6l6 6-6 6",
    wait: "M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",
    work: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1",
    cross: "M6 6l12 12M18 6L6 18",
  };
  export type IconName = keyof typeof PATHS;
</script>

<script lang="ts">
  let { name, class: size = "size-4" }: { name: IconName; class?: string } =
    $props();
</script>

<svg
  viewBox="0 0 24 24"
  class={["inline-block shrink-0", size]}
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <path d={PATHS[name]} />
</svg>
