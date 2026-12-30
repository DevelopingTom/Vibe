<script lang="ts">
  import { CONFIG } from '../engine/config';
  import { parallelTickets, ticketsPerSecond } from '../engine/game';
  import { format } from '../engine/format';
  import { TICKETS } from './content';
  import { game } from './game.svelte';
  import { blurIntensity, TICKETS_BLUR_FROM } from './motion';
  import SpeedBlur from './SpeedBlur.svelte';
  import { drawTickets } from './strips';

  const VISIBLE_CARDS = 3;

  const s = $derived(game.state);
  const parallel = $derived(parallelTickets(s));
  const perSecond = $derived(ticketsPerSecond(s));
  const blur = $derived(blurIntensity(s, TICKETS_BLUR_FROM));
  const cost = CONFIG.ticketCost;
  const progress = $derived(s.ticketProgress.div(cost).toNumber() * 100);

  // The cards are a sample: the engine only knows ticket counts.
  const cursor = $derived(
    s.runTickets.lt(1e15) ? s.runTickets.toNumber() % TICKETS.length : 0,
  );
  const at = (offset: number) =>
    TICKETS[(((cursor + offset) % TICKETS.length) + TICKETS.length) % TICKETS.length];

  const inProgress = $derived(Math.min(parallel, VISIBLE_CARDS));
  const tested = $derived(s.techs.includes('qa'));
  const columns = $derived([
    { name: 'Todo', color: '#f2a65a', info: '', cards: [at(parallel), at(parallel + 1), at(parallel + 2)] },
    {
      name: 'In Progress',
      color: '#4d9bff',
      info: `${format(perSecond)}/s`,
      cards: Array.from({ length: inProgress }, (_, i) => at(i)),
    },
    ...(tested
      ? [{ name: 'Test', color: '#b48cff', info: '×2 money', cards: s.runTickets.gte(1) ? [at(-1)] : [] }]
      : []),
    {
      name: 'Done',
      color: '#45d483',
      info: format(s.runTickets),
      cards: [1, 2, 3]
        .map((n) => (tested ? n + 1 : n))
        .filter((n) => s.runTickets.gte(n))
        .map((n) => `✓ ${at(-n)}`),
    },
  ]);
</script>

<section>
  {#each columns as column (column.name)}
    <div class="column" style:--tone={column.color}>
      <h3>{column.name} <small class="num">{column.info}</small></h3>
      <div class="cards">
        {#if blur}
          <SpeedBlur draw={() => drawTickets(column.color)} intensity={blur} speed={700} gain={3.6} />
        {:else}
          {#each column.cards as card, i (i)}
            <p>
              <span class="title">{card}</span>
              {#if column.name === 'In Progress'}
                <span class="bar"><span style:width="{progress}%"></span></span>
                <small class="num">{format(s.ticketProgress)} / {format(cost)}</small>
              {/if}
            </p>
          {/each}
          {#if column.name === 'In Progress' && parallel > VISIBLE_CARDS}
            <small>+{parallel - VISIBLE_CARDS} more in parallel</small>
          {/if}
        {/if}
      </div>
    </div>
  {/each}
</section>

<style>
  section {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    gap: 10px;
    height: 100%;
    padding: 10px;
  }
  .column {
    display: flex;
    flex-direction: column;
    min-height: 0;
    padding: 9px 10px;
    background: var(--raised);
    border-radius: 4px;
  }
  h3 {
    display: flex;
    justify-content: space-between;
    margin: 0 0 7px;
    color: var(--tone);
    font-size: 13px;
  }
  .cards {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  p {
    display: flex;
    flex-wrap: wrap;
    column-gap: 8px;
    align-items: baseline;
    margin-bottom: 8px;
    padding: 10px 12px;
    background: var(--surface);
    border-left: 4px solid var(--tone);
    border-radius: 4px;
    font-size: 15px;
    line-height: 1.3;
  }
  .title {
    flex: 0 0 100%;
  }
  .bar {
    /* A full row of its own, under the title. */
    flex: 0 0 100%;
    height: 6px;
    margin: 7px 0 2px;
    overflow: hidden;
    background: var(--raised);
    border-radius: 3px;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--tone);
  }
</style>
