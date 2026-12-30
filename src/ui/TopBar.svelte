<script lang="ts">
  import { codePerKey, codePerSecond, featureMultiplier, hasProjectManagement, moneyPerSecond } from '../engine/game';
  import { format, formatMoney } from '../engine/format';
  import { game } from './game.svelte';

  const s = $derived(game.state);
  const stats = $derived([
    { label: 'Money', value: formatMoney(s.money), sub: `+${formatMoney(moneyPerSecond(s))}/s`, color: 'green' },
    { label: 'Code output', value: `${format(codePerSecond(s))} lines/s`, sub: `+${format(codePerKey(s))} per key`, color: 'blue' },
    ...(s.features > 0
      ? [{ label: 'Features', value: `×${format(featureMultiplier(s))}`, sub: `${s.features} submitted`, color: 'orange' }]
      : []),
    ...(hasProjectManagement(s)
      ? [{ label: 'Project Points', value: format(s.projectPoints), sub: `${s.prestiges} shipped`, color: 'purple' }]
      : []),
    { label: 'Jobs automated', value: format(s.jobsAutomated), sub: 'never resets', color: 'orange' },
  ]);
</script>

<header class="card">
  <div class="brand">
    <svg viewBox="0 0 32 32" width="34" aria-hidden="true" fill="none" stroke="var(--blue)" stroke-width="3">
      <path d="M27 16a11 11 0 1 1-5-9.2" />
      <path d="M21.5 16a5.5 5.5 0 1 1-2.5-4.6" />
      <path d="M22 1.5v6h-6" />
    </svg>
    <div><strong>Recursive</strong><br /><small>Build. Automate. Repeat.</small></div>
  </div>
  {#each stats as stat (stat.label)}
    <div class="stat">
      <small>{stat.label}</small>
      <strong class="num" style:color="var(--{stat.color})">{stat.value}</strong>
      <small class="num">{stat.sub}</small>
    </div>
  {/each}
  <div class="stat role"><small>Current role</small><strong>{hasProjectManagement(s) ? 'Project Manager' : 'Developer'}</strong><small>Human, allegedly</small></div>
</header>

<style>
  header {
    grid-column: 1 / -1;
    display: flex;
    flex-wrap: wrap;
    gap: 12px 36px;
    align-items: center;
    padding: 10px 16px;
  }
  .brand {
    display: flex;
    gap: 12px;
    align-items: center;
    margin-right: 12px;
  }
  .stat {
    display: flex;
    flex-direction: column;
    min-width: 92px;
  }
  .stat strong {
    font-size: 19px;
    line-height: 1.25;
  }
  .role {
    margin-left: auto;
  }
</style>
