<!-- The one thing asked for: write a message, add a Subscription or inspect a Message. -->
<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { describeFilter, matches, type Filter } from "./filters";
  import { ui } from "./ui.svelte";
  import { refusal, type Action, type State } from "./rules";
  import { parseValue } from "./values";

  let {
    state: current,
    perform,
  }: { state: State; perform: (action: Action) => void } = $props();

  function publish() {
    const properties = Object.fromEntries(
      ui.properties
        .filter((p) => p.name && p.value !== "")
        .map((p) => [p.name, parseValue(p.value)])
    );
    perform({ type: "publish", subject: ui.subject, properties });
    ui.panel = null;
  }

  const inspected = $derived(
    typeof ui.panel === "object" && ui.panel
      ? current.published[ui.panel.inspect]
      : undefined
  );

  let name = $state("");
  let kind = $state<Filter["type"]>("true");
  let subject = $state("");
  let field = $state("");
  let equals = $state("");
  let expression = $state("total > 100");
  let error = $state("");

  const KINDS = [
    { id: "true", title: "Everything", hint: "Every message gets a copy" },
    {
      id: "correlation",
      title: "Property equals",
      hint: "A correlation filter",
    },
    { id: "sql", title: "Condition", hint: "A SQL filter" },
  ] as const;

  function create(event: SubmitEvent) {
    event.preventDefault();
    const filter: Filter =
      kind === "sql"
        ? { type: "sql", expression }
        : kind === "true"
          ? { type: "true" }
          : {
              type: "correlation",
              ...(subject && { subject }),
              // Half a condition is kept, so that it is refused rather than silently dropped.
              ...((field || equals) && {
                properties: { [field]: parseValue(equals) },
              }),
            };
    error = refusal(current.subscriptions, name.trim(), filter) ?? "";
    if (error) return;
    perform({ type: "addSubscription", name: name.trim(), filter });
    name = "";
    ui.panel = null;
  }
  const box = "w-full rounded-lg border bg-background px-2.5 py-1.5";
</script>

<div class="mb-3 flex items-center justify-between">
  <h2 class="m-0!">
    {ui.panel === "compose"
      ? "Message"
      : ui.panel === "subscribe"
        ? "New subscription"
        : (inspected?.messageId ?? "Message")}
  </h2>
  <button
    class="px-2 text-xl"
    aria-label="Close"
    onclick={() => (ui.panel = null)}
  >
    ×
  </button>
</div>

{#if ui.panel === "compose"}
  <form
    class="space-y-3"
    onsubmit={(event) => {
      event.preventDefault();
      publish();
    }}
  >
    <label class="block">
      Subject<input class={box} bind:value={ui.subject} required />
    </label>
    <div>
      <div class="mb-1 font-semibold">Properties</div>
      {#each ui.properties as property, index (index)}
        <div class="mb-1.5 flex items-center gap-1.5">
          <input
            class={box}
            aria-label="Property name"
            placeholder="name"
            bind:value={property.name}
          />
          <span class="text-muted-foreground">=</span>
          <input
            class={box}
            aria-label="Property value"
            placeholder="value"
            bind:value={property.value}
          />
          <button
            type="button"
            class="px-1.5 text-muted-foreground"
            aria-label="Remove property"
            onclick={() => ui.properties.splice(index, 1)}
          >
            ×
          </button>
        </div>
      {/each}
      <button
        type="button"
        class="text-primary"
        onclick={() => ui.properties.push({ name: "", value: "" })}
      >
        + Add property
      </button>
    </div>
    <Button type="submit" class="w-full">Publish</Button>
  </form>
{:else if ui.panel === "subscribe"}
  <form class="space-y-3" onsubmit={create}>
    <label class="block">
      Name<input class={box} bind:value={name} placeholder="big-orders" />
    </label>
    <div class="space-y-1.5" role="radiogroup" aria-label="Which messages">
      <div class="font-semibold">Which messages?</div>
      {#each KINDS as { id, title, hint } (id)}
        <button
          type="button"
          role="radio"
          aria-checked={kind === id}
          class="block w-full rounded-lg border px-3 py-1.5 text-left aria-checked:border-2 aria-checked:border-primary"
          onclick={() => (kind = id)}
        >
          <strong>{title}</strong>
          <span class="text-[0.8rem] text-muted-foreground">{hint}</span>
        </button>
      {/each}
    </div>
    {#if kind === "correlation"}
      <input
        class={box}
        aria-label="Subject is"
        placeholder="Subject is (optional)"
        bind:value={subject}
      />
      <div class="flex items-center gap-1.5">
        <input
          class={box}
          aria-label="Property"
          placeholder="region"
          bind:value={field}
        />
        =
        <input
          class={box}
          aria-label="Equals"
          placeholder="EU"
          bind:value={equals}
        />
      </div>
    {:else if kind === "sql"}
      <input
        class="{box} font-mono"
        aria-label="SQL expression"
        bind:value={expression}
      />
    {/if}
    {#if error}<p role="alert" class="text-destructive">{error}</p>{/if}
    <Button type="submit" class="w-full">Create</Button>
  </form>
{:else if inspected}
  <dl class="mb-3 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-0.5">
    <dt class="text-muted-foreground">Subject</dt>
    <dd>{inspected.subject}</dd>
    {#each Object.entries(inspected.properties) as [key, value] (key)}
      <dt class="text-muted-foreground">{key}</dt>
      <dd>{JSON.stringify(value)}</dd>
    {/each}
  </dl>
  <div class="mb-1 font-semibold">Who got a copy</div>
  <ul>
    {#each current.subscriptions as { id, name, filter } (id)}
      {const hit = $derived(matches(filter, inspected))}
      <li class={hit ? "" : "text-muted-foreground"}>
        {hit ? "✓" : "✕"}
        {name} <code class="text-[0.8rem]">{describeFilter(filter)}</code>
      </li>
    {/each}
  </ul>
  <h3>System properties</h3>
  <dl class="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-0.5">
    <dt class="text-muted-foreground">MessageId</dt>
    <dd>{inspected.messageId}</dd>
    <dt class="text-muted-foreground">SequenceNumber</dt>
    <dd>{inspected.sequenceNumber}</dd>
    <dt class="text-muted-foreground">ContentType</dt>
    <dd>{inspected.contentType}</dd>
    <dt class="text-muted-foreground">EnqueuedTimeUtc</dt>
    <dd>{(inspected.enqueuedAt / 1000).toFixed(1)}s into the run</dd>
  </dl>
{/if}
