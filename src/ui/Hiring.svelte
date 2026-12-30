<script lang="ts">
  import { AGENTS, type AgentRole } from '../engine/agents';
  import { agentCapacity, agentCost, agentCount, canHire } from '../engine/game';
  import { formatMoney } from '../engine/format';
  import { game } from './game.svelte';
  import { glow } from './glow';

  const s = $derived(game.state);
  const full = $derived(agentCount(s) >= agentCapacity(s));
  const price = $derived(formatMoney(agentCost(s)));

  function hire(event: MouseEvent, role: AgentRole) {
    if (game.hire(role)) glow((event.currentTarget as Element).closest('.agent'));
  }
</script>

<section class="card">
  <h2>Hire agents <small class="num">{agentCount(s)} / {agentCapacity(s)}</small></h2>
  {#each AGENTS as agent (agent.id)}
    <div class="agent {agent.id}">
      <span class="icon" aria-hidden="true">{agent.icon}</span>
      <div>
        <strong>{agent.name}</strong> <small class="num">×{s.agents[agent.id]}</small><br />
        <small>{agent.description}</small>
      </div>
      <button
        class="num"
        disabled={!canHire(game.wallet)}
        aria-label={full ? `No room for a ${agent.name} agent` : `Hire a ${agent.name} agent for ${price}`}
        onclick={(event) => hire(event, agent.id)}>{full ? 'Full' : price}</button
      >
    </div>
  {/each}
  <p>Each feature submitted makes room for one more. The team stays until the project ships.</p>
</section>

<style>
  section {
    flex-shrink: 0;
  }
  h2 {
    display: flex;
    justify-content: space-between;
    padding: 12px 14px;
  }
  .agent {
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr) auto;
    gap: 10px;
    align-items: center;
    padding: 11px 14px;
    border-top: 1px solid var(--line);
  }
  .icon {
    color: var(--role);
    font: 16px var(--mono);
    text-align: center;
  }
  button {
    min-width: 82px;
    padding: 7px 10px;
    background: #6a43b8;
    border: 1px solid #8a63d8;
    border-radius: 4px;
    font-weight: 600;
  }
  button:hover:enabled {
    background: #7a50cf;
  }
  button:disabled {
    background: var(--raised);
    border-color: var(--line);
    color: var(--muted);
  }
  p {
    padding: 11px 14px;
    border-top: 1px solid var(--line);
    color: var(--muted);
    font-size: 13px;
  }
</style>
