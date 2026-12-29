<script lang="ts">
  import { CONFIG } from '../engine/config';
  import {
    canSubmitFeature,
    featureMultiplier,
    featureTarget,
    hasBugs,
    nextFeatureMultiplier,
  } from '../engine/game';
  import { format } from '../engine/format';
  import { game } from './game.svelte';
  import { glow } from './glow';

  const s = $derived(game.state);
  const current = $derived(featureMultiplier(s));
  const maxed = $derived(!Number.isFinite(featureTarget(s).toNumber()));
  const ready = $derived(canSubmitFeature(s));
  const next = $derived(ready ? nextFeatureMultiplier(s) : current.mul(CONFIG.featureStep));
  // Counted from the last feature, so that the bar starts empty.
  const needed = $derived(featureTarget(s).sub(s.submittedLines));
  const progress = $derived(Math.min(100, s.featureLines.div(needed).toNumber() * 100));
</script>

<section class="card">
  <h2>Feature {s.features + 1}</h2>
  {#if maxed && !ready}
    <p>Production is as high as features can take it: <strong class="num">×{format(current)}</strong>.</p>
  {:else}
    <p class="num">
      All production <strong>×{format(current)} → ×{format(next)}</strong>
    </p>
    <div class="bar" role="progressbar" aria-label="Feature" aria-valuenow={Math.floor(progress)}>
      <span style:width="{progress}%"></span>
    </div>
    <small class="num">
      {#if ready}
        {format(s.featureLines)} lines written. More lines, bigger bonus.
      {:else}
        {format(s.featureLines)} / {format(needed)} lines
      {/if}
    </small>
    {#if ready}
      <button
        onclick={() => game.submitFeature()}
        {@attach (element) => glow(element, '242 166 90')}
      >
        Submit feature
      </button>
      <small>{hasBugs(s) ? 'Resets money, plugins and bugs' : 'Resets money and plugins'}, not the project.</small>
    {/if}
  {/if}
</section>

<style>
  section {
    display: grid;
    gap: 8px;
    padding: 12px 14px;
  }
  strong {
    color: var(--orange);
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
    background: var(--orange);
  }
  button {
    padding: 8px 14px;
    background: #9a5a1c;
    border: 1px solid #c97f35;
    border-radius: 4px;
    font-weight: 600;
  }
  button:hover {
    background: #b06a25;
  }
</style>
