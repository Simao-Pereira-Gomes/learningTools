<!-- The Topic, its Subscriptions and their Consumers. The Producer, the dashed box and envelopes can be clicked. -->
<script lang="ts">
  import Icon from "../../../frame/Icon.svelte";
  import type { Replay } from "../../../engine";
  import ActorBox from "../ActorBox.svelte";
  import { PRODUCER } from "../rules";
  import Tokens from "../Tokens.svelte";
  import type { Token } from "../tokens";
  import { travellingDots, wire, type Scene } from "../travel";
  import { describeFilter } from "./filters";
  import { actorName } from "./names";
  import { ui } from "./ui.svelte";
  import { MAX_SUBSCRIPTIONS, TOPIC, type Action, type State } from "./rules";

  let {
    replay,
    perform,
  }: { replay: Replay<State>; perform: (action: Action) => void } = $props();

  const HEIGHT = 540;
  const SUB = { width: 250, height: 100 };
  const CON = { width: 220, height: 100 };
  const subscriptions = $derived(replay.state.subscriptions);
  const room = $derived(subscriptions.length < MAX_SUBSCRIPTIONS ? 1 : 0);
  const rowY = (index: number) =>
    (HEIGHT * (index + 1)) / (subscriptions.length + room + 1);

  function position(id: string) {
    if (id === PRODUCER) return { x: 75, y: HEIGHT / 2 };
    if (id === TOPIC) return { x: 250, y: HEIGHT / 2 };
    const consumer = subscriptions.findIndex((s) => s.consumer.id === id);
    if (consumer >= 0) return { x: 830, y: rowY(consumer) };
    return { x: 525, y: rowY(subscriptions.findIndex((s) => s.id === id)) };
  }
  const scene: Scene = $derived({
    position,
    halfWidth: (id) =>
      id === PRODUCER || id === TOPIC
        ? 65
        : id.startsWith("consumer:")
          ? CON.width / 2
          : SUB.width / 2,
    actorName,
  });

  // One token for each copy, from the Topic to completion.
  const tokens = $derived.by(() => {
    const all: Token[] = travellingDots(
      replay.inFlight,
      replay.moment,
      scene
    ).map(({ key, x, y, text, label }) => {
      const [id, , to] = key.split(" ");
      return {
        key: `${id}@${(to ?? "").replace("consumer:", "")}`,
        x,
        y,
        text,
        label,
        phase: "moving",
      };
    });
    subscriptions.forEach(({ id, name, queue, consumer, completed }, row) => {
      const y = rowY(row) + 18;
      const shown = queue.waiting.length > 4 ? 3 : 4;
      queue.waiting.slice(0, shown).forEach((message, i) =>
        all.push({
          key: `${message.id}@${id}`,
          x: 438 + i * 56,
          y,
          text: message.id,
          label: `${name} holds ${message.id}`,
          phase: "waiting",
        })
      );
      const hidden = queue.waiting.length - shown;
      if (hidden > 0)
        all.push({
          key: `more ${id}`,
          x: 438 + shown * 56,
          y,
          text: `+${hidden}`,
          label: `${name} holds ${hidden} more messages`,
          phase: "waiting",
        });
      if (consumer.message)
        all.push({
          key: `${consumer.message.id}@${id}`,
          x: 752,
          y,
          text: consumer.message.id,
          label: `${consumer.message.id} processing`,
          phase: "locked",
        });
      completed.slice(-2).forEach((message, i) =>
        all.push({
          key: `${message}@${id}`,
          x: 846 + i * 56,
          y,
          text: message,
          label: `${message} completed by ${name}`,
          phase: "completed",
        })
      );
    });
    return all;
  });
</script>

<svg viewBox="0 0 960 {HEIGHT}" class="block h-full w-full">
  <path class="wire" d={wire(PRODUCER, TOPIC, scene)} />
  {#each subscriptions as { id, consumer, paused } (id)}
    <path class="wire" d={wire(TOPIC, id, scene)} />
    <path
      class={["wire", paused && "broken"]}
      d={wire(id, consumer.id, scene)}
    />
  {/each}

  <ActorBox
    kind="producer"
    name="Producer"
    at={position(PRODUCER)}
    width={130}
    height={90}
    tone="primary"
  />
  <ActorBox
    kind="topic"
    name="Topic"
    at={position(TOPIC)}
    width={130}
    height={90}
    tone="primary"
  />

  {#each subscriptions as { id, name, filter, queue, consumer, paused } (id)}
    {const sub = $derived(position(id))}
    {const at = $derived(position(consumer.id))}
    <ActorBox
      kind="subscription"
      name={name.slice(0, 14)}
      at={sub}
      {...SUB}
      compact
    />
    <text
      class="fill-muted-foreground text-[13px]"
      text-anchor="middle"
      x={sub.x}
      y={sub.y - 6}
    >
      {describeFilter(filter).slice(0, 30)}
    </text>
    <rect
      class="fill-card {consumer.message ? 'stroke-warn' : 'stroke-border'}"
      stroke-width="2"
      x={at.x - CON.width / 2}
      y={at.y - CON.height / 2}
      {...CON}
      rx="16"
    />
    <text
      class="fill-foreground text-[16px] font-semibold"
      x={at.x - CON.width / 2 + 14}
      y={at.y - 22}
    >
      Consumer{paused ? " (paused)" : ""}
    </text>
    <foreignObject
      x={at.x + CON.width / 2 - 46}
      y={at.y - CON.height / 2 + 8}
      width="38"
      height="32"
    >
      <button
        class="grid h-8 w-9 place-items-center rounded-lg border bg-background"
        aria-label="{paused ? 'Resume' : 'Pause'} {name} consumer"
        onclick={() => perform({ type: "toggleConsumer", subscriptionId: id })}
      >
        <Icon name={paused ? "play" : "pause"} />
      </button>
    </foreignObject>
  {/each}

  <Tokens {tokens} />
  <!-- Envelopes let clicks through, so a target lies over each. -->
  {#each tokens.filter((t) => !t.key.startsWith("more ")) as { key, x, y, text, label } (key)}
    <rect
      role="button"
      tabindex="0"
      aria-label="Inspect {label}"
      class="cursor-pointer fill-transparent hover:stroke-primary"
      stroke-width="2"
      x={x - 29}
      y={y - 22}
      width="58"
      height="44"
      rx="8"
      onclick={() => (ui.panel = { inspect: text })}
      onkeydown={(e) => e.key === "Enter" && (ui.panel = { inspect: text })}
    />
  {/each}

  <rect
    role="button"
    tabindex="0"
    aria-label="Write a message"
    class="cursor-pointer fill-transparent hover:stroke-primary"
    stroke-width="4"
    x={position(PRODUCER).x - 65}
    y={HEIGHT / 2 - 45}
    width="130"
    height="90"
    rx="16"
    onclick={() => (ui.panel = "compose")}
    onkeydown={(e) => e.key === "Enter" && (ui.panel = "compose")}
  />
  {#if room}
    <g
      role="button"
      tabindex="0"
      class="cursor-pointer"
      onclick={() => (ui.panel = "subscribe")}
      onkeydown={(e) => e.key === "Enter" && (ui.panel = "subscribe")}
    >
      <rect
        class="fill-transparent stroke-primary"
        stroke-dasharray="6 5"
        stroke-width="2"
        x={525 - SUB.width / 2}
        y={rowY(subscriptions.length) - 30}
        width={SUB.width}
        height="60"
        rx="16"
      />
      <text
        class="fill-primary text-[17px] font-semibold"
        text-anchor="middle"
        x="525"
        y={rowY(subscriptions.length) + 6}
      >
        + Subscription
      </text>
    </g>
  {/if}
</svg>
