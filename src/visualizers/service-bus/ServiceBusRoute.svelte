<!-- Picks the Sandbox or Scenario named by the URL, or by the Share link in it. Each one is a Run of its own. -->
<script lang="ts">
  import type { SharedRun } from "../../engine";
  import DamagedShare from "../../frame/DamagedShare.svelte";
  import { sharedRunInUrl } from "../../frame/shareLink";
  import Actions from "./Actions.svelte";
  import { describe } from "./describe";
  import Diagram from "./Diagram.svelte";
  import { hrefFor, SERVICE_BUS } from "./id";
  import Lifelines from "./Lifelines.svelte";
  import { lifelines } from "./lifelines";
  import { rulesFor, type Action } from "./rules";
  import RunView from "./RunView.svelte";
  import { findScenario, sandbox } from "./scenarios";
  import TopicActions from "./topic/Actions.svelte";
  import { describe as describeTopic } from "./topic/describe";
  import TopicDiagram from "./topic/Diagram.svelte";
  import { topicRulesFor, type Action as TopicAction } from "./topic/rules";
  import { copyLifelines } from "./topic/lifelines";
  import { findTopicScenario } from "./topic/scenarios";

  const fromUrl = () => ({
    // The segment after `#/service-bus/`.
    id: location.hash.replace(/^#\/?/, "").split("?")[0].split("/")[1],
    shared: sharedRunInUrl<unknown>(),
  });

  // A Share link names its own Scenario. Anything unknown opens the Sandbox.
  function choose(
    id: string | undefined,
    shared: SharedRun<unknown> | undefined
  ) {
    const wanted = shared?.scenario ?? id ?? "";
    const topic = findTopicScenario(wanted);
    return topic
      ? { topic, shared: shared as SharedRun<TopicAction> | undefined }
      : {
          queue: findScenario(wanted) ?? sandbox,
          shared: shared as SharedRun<Action> | undefined,
        };
  }

  /** A link can be readable yet name something this site does not have. */
  function opens({ visualizer, scenario }: SharedRun<unknown>) {
    return (
      visualizer === SERVICE_BUS &&
      (findScenario(scenario) ?? findTopicScenario(scenario)) !== undefined
    );
  }

  let page = $state.raw(fromUrl());
</script>

<svelte:window onhashchange={() => (page = fromUrl())} />

{#key page}
  {#await page.shared then shared}
    {#if shared === "damaged" || (shared && !opens(shared))}
      <DamagedShare what="link" freshHref={hrefFor("")} />
    {:else}
      {const chosen = $derived(choose(page.id, shared))}
      {#if chosen.topic}
        <RunView
          scenario={chosen.topic}
          rules={topicRulesFor(chosen.topic.setup)}
          shared={chosen.shared}
          describe={describeTopic}
        >
          {#snippet diagram(replay, perform)}
            <TopicDiagram {replay} {perform} />
          {/snippet}
          {#snippet actions(state, perform)}
            <TopicActions {state} {perform} />
          {/snippet}
          {#snippet history(replay)}
            <Lifelines
              lines={copyLifelines(replay.events, replay.moment)}
              moment={replay.moment}
              max={4}
            />
          {/snippet}
        </RunView>
      {:else}
        <RunView
          scenario={chosen.queue}
          rules={rulesFor(chosen.queue.setup)}
          shared={chosen.shared}
          {describe}
        >
          {#snippet diagram(replay, perform)}
            <Diagram {replay} {perform} />
          {/snippet}
          {#snippet actions(state, perform)}
            <Actions {state} {perform} />
          {/snippet}
          {#snippet history(replay)}
            <Lifelines
              lines={lifelines(replay.events, replay.moment)}
              moment={replay.moment}
            />
          {/snippet}
        </RunView>
      {/if}
    {/if}
  {/await}
{/key}
