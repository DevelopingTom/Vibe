<script module lang="ts">
  /** Plugins the player has already seen in the list; unknown until the save is read. */
  let known: string[] | undefined;
</script>

<script lang="ts">
  import { canBuy, isMaxed, isUnlocked, pluginCost } from '../engine/game';
  import { formatMoney } from '../engine/format';
  import { CATEGORIES, PLUGINS, type PluginId } from '../engine/plugins';
  import { game } from './game.svelte';
  import { appear, glow } from './glow';

  const s = $derived(game.state);
  const unlocked = $derived(PLUGINS.filter((p) => isUnlocked(s, p.id)));
  const groups = $derived(
    CATEGORIES.map((name) => ({ name, plugins: unlocked.filter((p) => p.category === name) })).filter(
      (group) => group.plugins.length > 0,
    ),
  );
  const price = (id: PluginId) => formatMoney(pluginCost(id, s.plugins[id]));

  const rows: Partial<Record<PluginId, HTMLElement>> = $state({});
  const ids = $derived(unlocked.map((p) => p.id).join(' '));

  $effect(() => {
    if (!game.ready) return;
    const listed = ids.split(' ') as PluginId[];
    for (const id of listed) if (known && !known.includes(id) && rows[id]) appear(rows[id]);
    known = listed;
  });

  function buy(event: MouseEvent, id: PluginId) {
    if (game.buy(id)) glow((event.currentTarget as Element).closest('.plugin'));
  }
</script>

<section class="card">
  <h2>Plugins</h2>
  {#each groups as group (group.name)}
    <h3>{group.name}</h3>
    {#each group.plugins as plugin (plugin.id)}
      <div class="plugin" bind:this={rows[plugin.id]}>
        <span class="icon" aria-hidden="true">{plugin.icon}</span>
        <div>
          <strong>{plugin.name}</strong> <small class="num">Lv. {s.plugins[plugin.id]}</small><br />
          <small>{plugin.description}</small>
        </div>
        {#if isMaxed(s, plugin.id)}
          <small class="max">Max</small>
        {:else}
          <button
            class="num"
            disabled={!canBuy(game.wallet, plugin.id)}
            aria-label="Buy {plugin.name} for {price(plugin.id)}"
            onclick={(event) => buy(event, plugin.id)}>{price(plugin.id)}</button
          >
        {/if}
      </div>
    {/each}
  {/each}
</section>

<style>
  section {
    /* The list scrolls so that Submit and Ship stay in sight below it. */
    flex: 0 1 auto;
    min-height: 150px;
    /* A plugin that appears is slightly too wide for a moment. */
    overflow: hidden auto;
    scrollbar-width: thin;
    scrollbar-color: var(--line) transparent;
  }
  .max {
    min-width: 82px;
    text-align: center;
  }
  h2 {
    padding: 12px 14px;
  }
  h3 {
    margin: 0;
    padding: 5px 14px;
    background: var(--raised);
    border-top: 1px solid var(--line);
    color: var(--muted);
    font-size: 12px;
    font-weight: 600;
  }
  .plugin {
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr) auto;
    gap: 10px;
    align-items: center;
    padding: 11px 14px;
    border-top: 1px solid var(--line);
  }
  .icon {
    color: var(--blue);
    font: 18px var(--mono);
    text-align: center;
  }
  button {
    min-width: 82px;
    padding: 7px 10px;
    background: #2461bd;
    border: 1px solid #4080df;
    border-radius: 4px;
    font-weight: 600;
  }
  button:hover:enabled {
    background: #2d70d6;
  }
  button:disabled {
    background: var(--raised);
    border-color: var(--line);
    color: var(--muted);
  }
</style>
