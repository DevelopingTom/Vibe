<script lang="ts">
  import { game } from './game.svelte';

  let dialog = $state<HTMLDialogElement>();
</script>

<button class="open" onclick={() => dialog?.showModal()}>New game</button>

<dialog bind:this={dialog} class="card" aria-labelledby="new-game-title">
  <h2 id="new-game-title">Start over from nothing?</h2>
  <p>
    You lose everything: money, plugins, features, agents, Project Points, technologies and Jobs
    Automated.
  </p>
  <div class="actions">
    <button onclick={() => dialog?.close()}>Cancel</button>
    <button class="danger" onclick={() => game.restart()}>Erase and restart</button>
  </div>
</dialog>

<style>
  .open {
    margin: auto 12px 0;
    padding: 6px 10px;
    background: none;
    border: 1px solid var(--line);
    border-radius: 4px;
    color: var(--muted);
  }
  .open:hover {
    color: var(--text);
  }
  dialog[open] {
    display: grid;
    gap: 12px;
    max-width: 400px;
    padding: 16px;
    color: var(--text);
  }
  dialog::backdrop {
    background: rgb(0 0 0 / 0.6);
  }
  .actions {
    display: flex;
    gap: 10px;
    justify-content: flex-end;
  }
  .actions button {
    padding: 8px 14px;
    background: var(--raised);
    border: 1px solid var(--line);
    border-radius: 4px;
  }
  .actions .danger {
    background: #7d2b38;
    border-color: #b04556;
    font-weight: 600;
  }
</style>
