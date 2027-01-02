<script lang="ts">
  import { comboMultiplier, moneyPerSecond, openFiles } from '../engine/game';
  import { format, formatMoney } from '../engine/format';
  import CodePane from './CodePane.svelte';
  import { fileName } from './content';
  import { game } from './game.svelte';

  /** Files side by side; past this, they also get tabs. */
  const MAX_PANES = 3;

  /** File wanted in each pane, from the left. */
  let wanted = $state([0, 1, 2]);
  let focus = $state(0);

  const s = $derived(game.state);
  const files = $derived(openFiles(s));
  const panes = $derived.by(() => {
    const count = Math.min(files, MAX_PANES);
    // Submitting a feature closes files: the first ones take the place of those gone.
    const kept = wanted.slice(0, count).map((file) => (file < files ? file : -1));
    const spare = Array.from({ length: count }, (_, file) => file).filter((f) => !kept.includes(f));
    return kept.map((file) => (file < 0 ? spare.shift()! : file));
  });
  const focused = $derived(Math.min(focus, panes.length - 1));

  /** Opens a file in the focused pane, unless it is already on screen. */
  function open(file: number) {
    const shown = panes.indexOf(file);
    if (shown >= 0) {
      focus = shown;
      return;
    }
    const position = focused;
    wanted = panes.map((f, i) => (i === position ? file : f));
  }
</script>

<section class="card">
  {#if files > MAX_PANES}
    <div class="tabs" role="group" aria-label="Open files">
      {#each { length: files }, file}
        <button
          class={{ current: file === panes[focused], shown: panes.includes(file) }}
          aria-pressed={file === panes[focused]}
          onclick={() => open(file)}
        >
          <b>TS</b>
          {fileName(file)}
        </button>
      {/each}
    </div>
  {/if}
  <div class="editor">
    {#each panes as file, i (i)}
      <CodePane
        {file}
        position={i}
        focused={i === focused}
        split={panes.length > 1}
        onfocus={() => (focus = i)}
      />
    {/each}
    <span class="live card num">
      <strong>+{formatMoney(moneyPerSecond(s))}/s</strong>
      <small>Type anything: +{format(game.perKey)} per key</small>
      {#if s.plugins.hotreload}
        <small class="combo">Combo ×{comboMultiplier(s).toFixed(2)}</small>
      {/if}
    </span>
  </div>
</section>

<style>
  section {
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
  }
  .tabs {
    display: flex;
    flex-shrink: 0;
    overflow-x: auto;
    scrollbar-width: thin;
    scrollbar-color: var(--line) transparent;
    border-bottom: 1px solid var(--line);
  }
  .tabs button {
    flex-shrink: 0;
    padding: 6px 14px;
    background: none;
    border: 0;
    border-right: 1px solid var(--line);
    color: var(--muted);
    font-size: 13px;
  }
  .tabs .shown {
    color: var(--text);
  }
  .tabs .current {
    background: var(--raised);
  }
  .tabs b {
    color: var(--blue);
    font-size: 12px;
  }
  .tabs button:focus-visible {
    outline-offset: -2px;
  }
  .editor {
    position: relative;
    display: flex;
    flex: 1;
    min-height: 0;
  }
  .live {
    position: absolute;
    top: 50px;
    right: 12px;
    display: flex;
    flex-direction: column;
    padding: 8px 14px;
    text-align: right;
    /* A click on it is meant for the file below. */
    pointer-events: none;
  }
  .live strong {
    color: var(--green);
    font-size: 17px;
  }
  .combo {
    color: var(--orange);
  }
</style>
