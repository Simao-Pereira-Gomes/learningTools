<!-- One Run of a Sandbox or Scenario, in the site's frame. -->
<script lang="ts" generics="State, Action, Task">
  import { untrack, type Snippet } from "svelte";
  import type { LoggedEvent, Replay, Rules, SharedRun } from "../../engine";
  import Frame from "../../frame/Frame.svelte";
  import { createPlayback } from "../../frame/playback.svelte";
  import { linkTo } from "../../frame/shareLink";
  import Explanation from "./Explanation.svelte";
  import Notes from "./Notes.svelte";
  import ScenarioNav from "./ScenarioNav.svelte";
  import type { Guide } from "./guide";
  import { SERVICE_BUS } from "./id";

  interface Props {
    scenario: Guide<unknown>;
    rules: Rules<State, Action, Task>;
    shared?: SharedRun<Action>;
    describe: (event: LoggedEvent) => string;
    diagram: Snippet<[Replay<State>, (action: Action) => void]>;
    actions: Snippet<[State, (action: Action) => void]>;
    history?: Snippet<[Replay<State>]>;
  }

  let {
    scenario,
    rules,
    shared,
    describe,
    diagram: diagramOf,
    actions: actionsOf,
    history: historyOf,
  }: Props = $props();

  // Read once: the parent creates a new instance for another Scenario or Share link.
  const playback = createPlayback(
    untrack(() => rules),
    untrack(() => shared)
  );

  const share = () => linkTo(playback.share(SERVICE_BUS, scenario.id));
</script>

<Frame
  title="Azure Service Bus"
  {playback}
  {describe}
  {share}
  history={historyOf ? history : undefined}
>
  {#snippet diagram()}
    {@render diagramOf(playback.current, playback.perform)}
  {/snippet}
  {#snippet actions()}
    {@render actionsOf(playback.current.state, playback.perform)}
  {/snippet}
  {#snippet nav()}
    <ScenarioNav current={scenario.id} />
  {/snippet}
  {#snippet explanation()}
    <Explanation {scenario} />
  {/snippet}
  {#snippet notes()}
    <Notes {scenario} />
  {/snippet}
</Frame>

{#snippet history()}
  {@render historyOf!(playback.current)}
{/snippet}
