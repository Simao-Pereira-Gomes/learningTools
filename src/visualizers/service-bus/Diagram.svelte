<script lang="ts">
  import type { Replay } from "../../engine";
  import ActorBox from "./ActorBox.svelte";
  import ConsumerBox from "./ConsumerBox.svelte";
  import DeadLetters from "./DeadLetters.svelte";
  import {
    COMPLETED_AT,
    CONSUMER_BOX,
    DEAD_LETTER_AT,
    DEAD_LETTER_BOX,
    HEIGHT,
    position,
    PRODUCER_BOX,
    QUEUE_BOX,
    WIDTH,
  } from "./layout";
  import { actorName } from "./names";
  import { PRODUCER, type Action, type State } from "./rules";
  import { queueTokens } from "./tokens";
  import Tokens from "./Tokens.svelte";
  import { wire, type Scene } from "./travel";

  let {
    replay,
    perform,
  }: { replay: Replay<State>; perform: (action: Action) => void } = $props();

  const queue = $derived(replay.state.queue);
  const consumers = $derived(replay.state.consumers);
  const consumerIds = $derived(consumers.map((c) => c.id));

  const queueAt = $derived(position(queue.id, consumerIds));
  const scene: Scene = $derived({
    position: (id) => position(id, consumerIds),
    halfWidth: (id) =>
      (id === queue.id
        ? QUEUE_BOX
        : id === PRODUCER
          ? PRODUCER_BOX
          : CONSUMER_BOX
      ).width / 2,
    actorName,
  });
  const tokens = $derived(queueTokens(replay, scene));

  // Under the Queue: each lock, then each Message waiting to be delivered again.
  const lines = $derived([
    ...queue.locked.map(({ token, message, expiresAt }) => ({
      key: token,
      text: `${message.id}: lock ${Math.ceil((expiresAt - replay.moment) / 1000)}s, delivery ${message.deliveryCount}`,
    })),
    ...queue.waiting
      .filter((message) => message.deliveryCount > 0)
      .map(({ id, deliveryCount }) => ({
        key: id,
        text: `${id}: waiting, delivery count ${deliveryCount}`,
      })),
  ]);
  /** As many as there is room for. */
  const LINES = 3;
  const shownLines = $derived(
    lines.length > LINES ? lines.slice(0, LINES - 1) : lines
  );
  const lineAt = (index: number) =>
    queueAt.y + QUEUE_BOX.height / 2 + 20 + index * 19;
</script>

<svg viewBox="0 0 {WIDTH} {HEIGHT}" class="block h-full w-full">
  <path class="wire" d={wire(PRODUCER, queue.id, scene)} />
  {#each consumers as consumer (consumer.id)}
    <path
      class={["wire", consumer.crashed && "broken"]}
      d={wire(queue.id, consumer.id, scene)}
    />
  {/each}
  <path
    class="wire"
    d="M{queueAt.x} {queueAt.y + QUEUE_BOX.height / 2} V{DEAD_LETTER_AT.y -
      DEAD_LETTER_BOX.height / 2}"
  />

  <ActorBox
    kind="producer"
    name={actorName(PRODUCER)}
    at={position(PRODUCER, consumerIds)}
    {...PRODUCER_BOX}
    tone="primary"
  />

  <!-- The Queue, named above its pill, with how many are waiting. -->
  <rect
    class="fill-primary/10 stroke-primary"
    stroke-width="2"
    x={queueAt.x - QUEUE_BOX.width / 2}
    y={queueAt.y - QUEUE_BOX.height / 2}
    {...QUEUE_BOX}
    rx={QUEUE_BOX.height / 2}
  />
  <text
    class="fill-foreground text-[20px] font-semibold"
    text-anchor="end"
    x={queueAt.x - 6}
    y={queueAt.y - QUEUE_BOX.height / 2 - 12}
  >
    {actorName(queue.id)}
  </text>
  <rect
    class="fill-secondary"
    x={queueAt.x + 4}
    y={queueAt.y - QUEUE_BOX.height / 2 - 30}
    width="92"
    height="24"
    rx="12"
  />
  <text
    class="fill-foreground text-[14px] font-semibold"
    text-anchor="middle"
    x={queueAt.x + 50}
    y={queueAt.y - QUEUE_BOX.height / 2 - 13}
  >
    {queue.waiting.length} waiting
  </text>

  <text
    class="fill-ok text-[16px] font-semibold"
    text-anchor="middle"
    x={COMPLETED_AT.x}
    y={COMPLETED_AT.y - 40}
  >
    ✓ Completed
  </text>
  <rect
    class="fill-ok/5 stroke-ok/50"
    stroke-dasharray="5 4"
    x={COMPLETED_AT.x - 170}
    y={COMPLETED_AT.y - 29}
    width="340"
    height="58"
    rx="14"
  />

  <DeadLetters messages={queue.deadLetters} />

  {#each consumers as consumer (consumer.id)}
    <ConsumerBox {consumer} {perform} at={position(consumer.id, consumerIds)} />
  {/each}

  {#each shownLines as { key, text }, index (key)}
    <text
      class="fill-muted-foreground text-[15px]"
      text-anchor="middle"
      x={queueAt.x}
      y={lineAt(index)}
    >
      {text}
    </text>
  {/each}
  {#if lines.length > shownLines.length}
    <text
      class="fill-muted-foreground text-[15px]"
      text-anchor="middle"
      x={queueAt.x}
      y={lineAt(shownLines.length)}
    >
      and {lines.length - shownLines.length} more
    </text>
  {/if}

  <Tokens {tokens} />
</svg>
