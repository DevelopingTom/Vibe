<script lang="ts">
  import { CONFIG } from '../engine/config';
  import {
    featureMultiplier,
    hasProjectManagement,
    isProjectReady,
    prestigeGain,
    projectLines,
    projectSizes,
    startMoney,
  } from '../engine/game';
  import { format, formatPoints } from '../engine/format';
  import { game } from './game.svelte';
  import { glow } from './glow';

  let dialog = $state<HTMLDialogElement>();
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

  function confirm() {
    dialog?.close();
    game.prestige();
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
      <button
        class="primary"
        onclick={() => dialog?.showModal()}
        {@attach (element) => glow(element, '180 140 255')}
      >
        Ship for +{formatPoints(gain)}
      </button>
    {/if}
  </section>
{/if}

{#if gain > 0}
  <dialog bind:this={dialog} class="card" aria-labelledby="prestige-title">
    <h2 id="prestige-title">Ship the project and start over?</h2>
    <p>You gain <strong class="num">+{formatPoints(gain)}</strong> to spend on permanent technologies.</p>
    {#if !hasProjectManagement(s)}
      <p>You also become <strong>Project Manager</strong>, which opens a new view.</p>
    {/if}
    <p><b>Lost:</b> money, plugins, agents and the bonus from features.</p>
    <p><b>Kept:</b> Project Points, technologies and Jobs Automated.</p>
    {#if startMoney(s).gt(0)}
      <p class="num">The next project starts with ${format(startMoney(s))}.</p>
    {/if}
    <div class="actions">
      <button onclick={() => dialog?.close()}>Cancel</button>
      <button class="primary" onclick={confirm}>Ship project</button>
    </div>
  </dialog>
{/if}

<style>
  section,
  dialog[open] {
    display: grid;
    gap: 10px;
    padding: 14px;
  }
  dialog {
    max-width: 400px;
    color: var(--text);
  }
  dialog::backdrop {
    background: rgb(0 0 0 / 0.6);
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
  strong {
    color: var(--purple);
  }
  button {
    padding: 8px 14px;
    background: var(--raised);
    border: 1px solid var(--line);
    border-radius: 4px;
  }
  .primary {
    background: #6a43b8;
    border-color: #8a63d8;
    font-weight: 600;
  }
  .actions {
    display: flex;
    gap: 10px;
    justify-content: flex-end;
  }
</style>
