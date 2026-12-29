<script lang="ts">
  import { game } from './game.svelte';
</script>

<!-- Shown or hidden by DEBUG in App.svelte. -->
<div class="debug" role="toolbar" aria-label="Debug">
  <strong>Debug</strong>
  <button onclick={() => game.addPoints(1000)}>+1000 PP</button>
  <button class={{ on: game.free }} aria-pressed={game.free} onclick={() => (game.free = !game.free)}>
    Free upgrades: {game.free ? 'on' : 'off'}
  </button>
</div>

<style>
  .debug {
    grid-column: 1 / -1;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    padding: 4px 16px;
    border: 1px dashed var(--orange);
    border-radius: 6px;
    font-size: 13px;
  }
  strong {
    margin-right: 8px;
    color: var(--orange);
  }
  button {
    padding: 3px 10px;
    background: var(--raised);
    border: 1px solid var(--line);
    border-radius: 4px;
  }
  button:hover,
  .on {
    border-color: var(--orange);
  }
  .on {
    color: var(--orange);
  }
</style>
