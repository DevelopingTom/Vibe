<script lang="ts">
  import { canResearch, isTechOpen } from '../engine/game';
  import { format, formatPoints } from '../engine/format';
  import { TECH_BRANCHES, TECH_BY_ID, type TechDef, type TechId } from '../engine/techs';
  import { game } from './game.svelte';
  import { glow } from './glow';

  const s = $derived(game.state);

  function research(event: MouseEvent, id: TechId) {
    if (game.research(id)) glow((event.currentTarget as Element).closest('li'), '180 140 255');
  }
</script>

<section class="card">
  <header>
    <div>
      <h2>Project Management</h2>
      <p>Each technology is unique and permanent. It survives every project you ship.</p>
    </div>
    <p class="points num"><strong>{format(s.projectPoints)}</strong> Project Points to spend</p>
  </header>
  <div class="tree">
    {#each TECH_BRANCHES as branch (branch.name)}
      <div>
        <h3>{branch.name}</h3>
        <ol>
          {#each branch.techs as tech (tech.id)}
            {@render card(tech)}
          {/each}
        </ol>
      </div>
    {/each}
  </div>
</section>

{#snippet card(tech: TechDef)}
  <li class={{ owned: s.techs.includes(tech.id), locked: !isTechOpen(s, tech.id) }}>
    <h4>{tech.name}</h4>
    <p>{tech.description}</p>
    {#if s.techs.includes(tech.id)}
      <small class="done">✓ Researched</small>
    {:else if isTechOpen(s, tech.id)}
      <button
        class="num"
        disabled={!canResearch(game.wallet, tech.id)}
        aria-label="Research {tech.name} for {formatPoints(tech.cost)}"
        onclick={(event) => research(event, tech.id)}
      >
        {tech.cost} PP
      </button>
    {:else}
      <small class="num">
        {tech.cost} PP · needs {(tech.requires ?? [])
          .filter((id) => !s.techs.includes(id))
          .map((id) => TECH_BY_ID[id].name)
          .join(' and ')}
      </small>
    {/if}
  </li>
{/snippet}

<style>
  section {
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
    margin-bottom: 16px;
  }
  h2 {
    font-size: 17px;
  }
  header p,
  li p {
    color: var(--muted);
  }
  .points strong {
    color: var(--purple);
    font-size: 19px;
  }
  .tree {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
  }
  h3 {
    margin: 0 0 8px;
    color: var(--purple);
    font-size: 13px;
  }
  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    position: relative;
    display: grid;
    gap: 6px;
    padding: 10px 12px;
    background: var(--raised);
    border: 1px solid var(--line);
    border-radius: 6px;
  }
  /* The link to the technology before. */
  li + li {
    margin-top: 16px;
  }
  li + li::before {
    position: absolute;
    bottom: calc(100% + 1px);
    left: 50%;
    width: 2px;
    height: 16px;
    background: var(--line);
    content: '';
  }
  li.owned {
    border-color: var(--purple);
  }
  li.owned + li::before {
    background: var(--purple);
  }
  li.locked {
    background: none;
    border-style: dashed;
  }
  li.locked h4 {
    color: var(--muted);
  }
  .done {
    color: var(--purple);
  }
  h4 {
    margin: 0;
    font-size: 14px;
  }
  button {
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
    background: var(--surface);
    border-color: var(--line);
    color: var(--muted);
  }
  @media (max-width: 700px) {
    .tree {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
