<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import type { Filter, Properties } from "./filters";
  import {
    MAX_NAME_LENGTH,
    MAX_SUBSCRIPTIONS,
    refusal,
    type Action,
    type State,
  } from "./rules";
  import { parseValue } from "./values";

  let {
    state: current,
    perform,
  }: { state: State; perform: (action: Action) => void } = $props();

  let subject = $state("order");
  // The first two are what the Scenario's filters read. The viewer names any others.
  let properties = $state<{ name: string; value: string; added?: boolean }[]>([
    { name: "region", value: "EU" },
    { name: "total", value: "50" },
  ]);

  let name = $state("");
  let kind = $state<Filter["type"]>("true");
  let matchSubject = $state("");
  let matchName = $state("");
  let matchValue = $state("");
  let expression = $state("");
  let error = $state<string>();

  function addProperty() {
    properties.push({ name: "", value: "", added: true });
  }

  function publish(event: SubmitEvent) {
    event.preventDefault();
    const sent: Properties = Object.fromEntries(
      properties
        .filter((p) => p.name && p.value !== "")
        .map((p) => [p.name, parseValue(p.value)])
    );
    perform({ type: "publish", subject, properties: sent });
  }

  function filter(): Filter {
    if (kind === "sql") return { type: "sql", expression };
    if (kind === "true") return { type: "true" };
    return {
      type: "correlation",
      ...(matchSubject && { subject: matchSubject }),
      // Half a condition is kept, so that it is refused rather than silently dropped.
      ...((matchName || matchValue) && {
        properties: { [matchName]: parseValue(matchValue) },
      }),
    };
  }

  function create(event: SubmitEvent) {
    event.preventDefault();
    const action = {
      type: "addSubscription",
      name: name.trim(),
      filter: filter(),
    } as const;
    error = refusal(current.subscriptions, action.name, action.filter);
    if (error) return;
    perform(action);
    name = "";
  }
</script>

<form onsubmit={publish}>
  <fieldset>
    <legend>Publish a message</legend>
    <label>Subject <input bind:value={subject} size="8" required /></label>
    {#each properties as property, index (index)}
      {#if property.added}
        <label>
          Property name <input bind:value={property.name} size="8" />
        </label>
      {/if}
      <label>
        Value of {property.name} <input bind:value={property.value} size="6" />
      </label>
    {/each}
    <Button type="submit">Publish</Button>
    <Button variant="outline" onclick={addProperty}>Add property</Button>
  </fieldset>
</form>

<form onsubmit={create}>
  <fieldset>
    <legend>Create a subscription</legend>
    <label>
      Name <input bind:value={name} maxlength={MAX_NAME_LENGTH} size="12" />
    </label>
    <label>
      Filter
      <select bind:value={kind} aria-label="Filter">
        <option value="true">Everything</option>
        <option value="correlation">Correlation</option>
        <option value="sql">SQL</option>
      </select>
    </label>
    {#if kind === "correlation"}
      <label>Subject is <input bind:value={matchSubject} size="8" /></label>
      <label>Property <input bind:value={matchName} size="8" /></label>
      <label>Equals <input bind:value={matchValue} size="8" /></label>
    {:else if kind === "sql"}
      <label>
        SQL expression <input
          bind:value={expression}
          placeholder="total > 100"
        />
      </label>
    {/if}
    <Button
      type="submit"
      disabled={current.subscriptions.length >= MAX_SUBSCRIPTIONS}
    >
      Create subscription
    </Button>
    {#if error}
      <p role="alert">{error}</p>
    {/if}
  </fieldset>
</form>

<style>
  /* Side by side where there is room. */
  form {
    flex: 1 1 22rem;
    font-size: 0.85rem;
  }

  fieldset {
    height: 100%;
    box-sizing: border-box;
    margin: 0;
  }

  fieldset {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: 0.5rem 1rem;
    border: 1px solid var(--border);
    border-radius: 0.75rem;
    padding: 0.25rem 0.75rem 0.5rem;
  }

  legend {
    padding: 0 0.4rem;
    font-weight: 600;
  }

  label {
    font-size: 0.85rem;
  }

  input,
  select {
    padding-block: 0.15rem;
  }

  label {
    display: flex;
    flex-direction: column;
  }

  p {
    color: var(--destructive);
    flex-basis: 100%;
    margin: 0;
  }
</style>
