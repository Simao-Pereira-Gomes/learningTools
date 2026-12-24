<script lang="ts">
  import type { Replay } from "../../../engine";
  import ActorBox from "../ActorBox.svelte";
  import { BOX, HEIGHT, PRODUCER_BOX, WIDTH } from "../layout";
  import { PRODUCER } from "../rules";
  import { heldTokens, uniqueKeys, type Token } from "../tokens";
  import Tokens from "../Tokens.svelte";
  import { travellingDots, wire, type Scene } from "../travel";
  import { describeFilter } from "./filters";
  import { position } from "./layout";
  import { actorName } from "./names";
  import { TOPIC, type State } from "./rules";

  /** Wide enough for a row of five copies. */
  const SUBSCRIPTION_BOX = { width: 320, height: 104 };

  let { replay }: { replay: Replay<State> } = $props();

  const subscriptions = $derived(replay.state.subscriptions);
  const ids = $derived(subscriptions.map((s) => s.id));

  // Long text would spill out of its box. The list under the controls shows it in full.
  const short = (text: string) =>
    text.length > 15 ? `${text.slice(0, 14)}…` : text;

  const scene: Scene = $derived({
    position: (id) => position(id, ids),
    halfWidth: (id) =>
      (id === PRODUCER ? PRODUCER_BOX : id === TOPIC ? BOX : SUBSCRIPTION_BOX)
        .width / 2,
    actorName,
  });

  // A copy is known by its Message and where it is going, so it keeps one token.
  const moving = $derived(
    travellingDots(replay.inFlight, replay.moment, scene).map(
      ({ key, x, y, text, label }): Token => {
        const [id, , to] = key.split(" ");
        return {
          key: key.startsWith("more ") ? key : `${id}@${to}`,
          x,
          y,
          text,
          label,
          phase: "moving",
        };
      }
    )
  );
  const held = $derived(
    subscriptions.flatMap(({ id, name, queue }) => {
      const at = position(id, ids);
      return heldTokens(id, {
        items: queue.waiting,
        at: { x: at.x, y: at.y + 24 },
        perRow: 5,
        phase: "waiting",
        label: (message) => `${name} holds ${message}`,
        moreLabel: (count) => `${name} holds ${count} more messages`,
      }).map((token) =>
        token.key.startsWith("more ")
          ? token
          : { ...token, key: `${token.key}@${id}` }
      );
    })
  );
</script>

<svg viewBox="0 0 {WIDTH} {HEIGHT}" class="block h-full w-full">
  <path class="wire" d={wire(PRODUCER, TOPIC, scene)} />
  {#each ids as id (id)}
    <path class="wire" d={wire(TOPIC, id, scene)} />
  {/each}

  <ActorBox
    kind="producer"
    name={actorName(PRODUCER)}
    at={position(PRODUCER, ids)}
    {...PRODUCER_BOX}
  />
  <ActorBox
    kind="topic"
    name={actorName(TOPIC)}
    at={position(TOPIC, ids)}
    {...BOX}
    tone="primary"
  />
  {#each subscriptions as { id, name, filter } (id)}
    <ActorBox
      kind="subscription"
      name={short(name)}
      status={short(describeFilter(filter))}
      at={position(id, ids)}
      {...SUBSCRIPTION_BOX}
      compact
    />
  {/each}

  <Tokens tokens={uniqueKeys([...moving, ...held])} />
</svg>
