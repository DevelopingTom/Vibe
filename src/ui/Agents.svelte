<script lang="ts">
  import { AGENTS } from '../engine/agents';
  import { agentCapacity, agentCount, codePerSecond } from '../engine/game';
  import { format } from '../engine/format';
  import { game } from './game.svelte';

  /** More agents than this in a role are summed up on its last line. */
  const VISIBLE = 3;
  const WIDTH = 1000;

  const s = $derived(game.state);
  const count = $derived(agentCount(s));
  /** Middle of each role, where its link arrives. */
  const x = (i: number) => ((i + 0.5) / AGENTS.length) * WIDTH;
</script>

<section class="card">
  <header>
    <div>
      <h2>AI Workforce</h2>
      <p>A fully automated team. It asks no questions, and neither should you.</p>
    </div>
    <p class="num">Agents <strong>{count} / {agentCapacity(s)}</strong></p>
  </header>

  <div class="graph">
    <div class="node orchestrator">
      <span aria-hidden="true">⌬</span>
      <div>
        <b>Orchestrator</b><br />
        <small class="num">
          {count ? `${format(codePerSecond(s))} lines/s under control` : 'Waiting for someone to manage'}
        </small>
      </div>
    </div>
    <svg viewBox="0 0 {WIDTH} 100" preserveAspectRatio="none" aria-hidden="true">
      {#each AGENTS as role, i (role.id)}
        <path
          class={[role.id, { idle: s.agents[role.id] === 0 }]}
          d="M{WIDTH / 2} 0 C{WIDTH / 2} 60 {x(i)} 40 {x(i)} 100"
        />
      {/each}
    </svg>
    <ul>
      {#each AGENTS as role (role.id)}
        {@render team(role)}
      {/each}
    </ul>
  </div>
</section>

{#snippet team(role: (typeof AGENTS)[number])}
  <li class={role.id}>
    <div class={['node', { idle: s.agents[role.id] === 0 }]}>
      <span aria-hidden="true">{role.icon}</span>
      <div>
        <b>{role.name}</b> <small class="num">×{s.agents[role.id]}</small><br />
        <small>{role.description}{s.agents[role.id] > 1 ? ' each' : ''}</small>
      </div>
    </div>
    {#each { length: Math.min(s.agents[role.id], VISIBLE) }, i}
      <div class="agent num">
        {i === VISIBLE - 1 && s.agents[role.id] > VISIBLE
          ? `+${s.agents[role.id] - VISIBLE + 1} more`
          : `${role.name} #${i + 1}`}
      </div>
    {/each}
  </li>
{/snippet}

<style>
  section {
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow-y: auto;
    padding: 16px;
  }
  header {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 24px;
    align-items: center;
    justify-content: space-between;
  }
  h2 {
    font-size: 17px;
  }
  p {
    color: var(--muted);
  }
  strong {
    color: var(--blue);
    font-size: 17px;
  }
  .graph {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    padding: 24px 0 8px;
  }
  .node {
    display: flex;
    gap: 12px;
    align-items: center;
    min-width: 0;
    padding: 12px 14px;
    background: var(--raised);
    border: 1px solid var(--role);
    border-radius: 8px;
  }
  .node span {
    color: var(--role);
    font: 600 16px var(--mono);
  }
  .orchestrator {
    padding: 14px 22px;
    --role: var(--purple);
    box-shadow: 0 0 18px rgb(180 140 255 / 0.35);
  }
  .orchestrator span {
    font-size: 26px;
  }
  svg {
    width: 100%;
    height: 64px;
    flex-shrink: 0;
  }
  path {
    fill: none;
    stroke: var(--role);
    stroke-dasharray: 6 6;
    stroke-width: 2;
    vector-effect: non-scaling-stroke;
    animation: flow 0.8s linear infinite;
  }
  @keyframes flow {
    to {
      stroke-dashoffset: -12;
    }
  }
  path.idle {
    stroke: var(--line);
    animation: none;
  }
  .node.idle {
    border-color: var(--line);
  }
  .node.idle span {
    color: var(--muted);
  }
  @media (prefers-reduced-motion: reduce) {
    path {
      animation: none;
    }
  }
  ul {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
    width: 100%;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .agent {
    margin: 0 14px;
    padding: 5px 10px;
    border: 1px solid var(--role);
    border-radius: 6px;
    font-size: 13px;
    text-align: center;
  }
</style>
