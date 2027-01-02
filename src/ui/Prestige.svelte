<script lang="ts">
  import { CONFIG } from '../engine/config';
  import {
    featureMultiplier,
    hasProjectManagement,
    isProjectReady,
    prestigeGain,
    projectLines,
    projectSizes,
  } from '../engine/game';
  import { format, formatPoints } from '../engine/format';
  import { game } from './game.svelte';
  import { glow } from './glow';

  const s = $derived(game.state);
  const gain = $derived(prestigeGain(s));
  const ready = $derived(isProjectReady(s));
  const lines = $derived(projectLines(s));
  const multiplier = $derived(featureMultiplier(s));
  /** Next size worth reaching; none once the project cannot earn more. */
  const goal = $derived(projectSizes(s).find((size) => lines.lt(size.lines)));
  // Goals are many powers of ten away: a plain ratio would sit at zero until the very end.
  const progress = $derived.by(() => {
    if (!ready) return (multiplier.log10() / Math.log10(CONFIG.projectMultiplier)) * 100;
    if (!goal) return 100;
    return (lines.div(CONFIG.featureLines).log10() / Math.log10(goal.lines / CONFIG.featureLines)) * 100;
  });

  /** The button can show up right where "Submit feature" was: a double click must not ship. */
  const SETTLE_MS = 600;
  let shownAt = 0;

  function announce(element: Element) {
    shownAt = performance.now();
    glow(element, '180 140 255');
  }

  function ship() {
    if (performance.now() - shownAt > SETTLE_MS) game.prestige();
  }
</script>

<!-- One goal at a time: the project shows up with the first feature. -->
{#if s.features > 0 || hasProjectManagement(s) || gain > 0}
  <section class="card">
    <h2>{gain > 0 ? 'The project is ready' : 'Project'}</h2>
    <div class="bar" role="progressbar" aria-label="Project" aria-valuenow={Math.floor(progress)}>
      <span style:width="{progress}%"></span>
    </div>
    {#if !ready}
      <small class="num">
        Features ×{format(multiplier)} / ×{format(CONFIG.projectMultiplier)} to ship
      </small>
    {:else if goal}
      <small class="num">
        {format(lines)} / {format(goal.lines)} lines for {formatPoints(goal.points)}
      </small>
    {:else}
      <small>Finished: more lines will not earn more points.</small>
    {/if}
    {#if gain > 0}
      <button onclick={ship} {@attach announce}>Ship for +{formatPoints(gain)}</button>
      <small>Starts a new project. You keep Project Points and technologies.</small>
    {/if}
  </section>
{/if}

<style>
  section {
    display: grid;
    gap: 10px;
    padding: 14px;
  }
  .bar {
    height: 6px;
    overflow: hidden;
    background: var(--raised);
    border-radius: 3px;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--purple);
  }
  button {
    padding: 8px 14px;
    background: #6a43b8;
    border: 1px solid #8a63d8;
    border-radius: 4px;
    font-weight: 600;
  }
  button:hover {
    background: #7a50cf;
  }
</style>
