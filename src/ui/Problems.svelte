<script lang="ts">
  import { CONFIG } from '../engine/config';
  import { bugLoss, bugReward, openBugs } from '../engine/game';
  import { format, formatMoney } from '../engine/format';
  import { PROBLEMS } from './content';
  import { game } from './game.svelte';
  import { glow } from './glow';

  const VISIBLE = 20;

  const bugs = $derived(openBugs(game.state));
  const loss = $derived(Math.round(bugLoss(game.state) * 100));
  const shown = $derived(Math.min(bugs, VISIBLE));

  // The engine only knows a count. Rows keep an identity so that the one clicked is the one
  // that goes, and the next one slides under the pointer.
  let nextRow = 0;
  let rows = $state.raw<number[]>([]);
  let summary = $state<HTMLElement>();

  $effect.pre(() => {
    if (rows.length > shown) rows = rows.slice(0, shown);
    else if (rows.length < shown) {
      rows = [...rows, ...Array.from({ length: shown - rows.length }, () => nextRow++)];
    }
  });

  function fix(row: number) {
    if (!game.fixBug()) return;
    rows = rows.filter((r) => r !== row);
    glow(summary, '69 212 131');
  }
</script>

<div class="problems">
  <p class="num" bind:this={summary}>
    {#if bugs === 0}
      No problems. Automated code will fix that.
    {:else}
      <strong>−{loss}% income{loss >= CONFIG.bugMaxLoss * 100 ? ' (the worst it gets)' : ''}.</strong>
      Click a problem to fix it, or submit the feature to forget them all.
    {/if}
  </p>
  <ul>
    {#each rows as row (row)}
      <li>
        <button onclick={() => fix(row)}>
          <span aria-hidden="true">✕</span>
          {PROBLEMS[row % PROBLEMS.length]}
          <small class="num">+{formatMoney(bugReward(game.state))}</small>
        </button>
      </li>
    {/each}
  </ul>
  {#if bugs > VISIBLE}
    <small class="num">+{format(bugs - VISIBLE)} more. You may need help.</small>
  {/if}
</div>

<style>
  .problems {
    height: 100%;
    overflow-y: auto;
    padding: 8px;
  }
  p {
    padding: 4px 8px;
    border-radius: 4px;
    color: var(--muted);
  }
  strong,
  span {
    color: #ff7b8a;
  }
  ul {
    margin: 4px 0;
    padding: 0;
    list-style: none;
  }
  button {
    display: flex;
    gap: 10px;
    width: 100%;
    padding: 4px 8px;
    background: none;
    border: 0;
    border-radius: 4px;
    font: 13px/1.5 var(--mono);
    text-align: left;
  }
  button small {
    margin-left: auto;
    color: var(--green);
  }
  button:hover,
  button:focus-visible {
    background: var(--raised);
  }
  .problems > small {
    padding: 0 8px;
  }
</style>
