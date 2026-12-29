<script lang="ts">
  import { game } from './game.svelte';

  let list: HTMLElement;

  $effect(() => {
    game.logs;
    list.scrollTop = list.scrollHeight;
  });
</script>

<div class="logs" bind:this={list} role="log" aria-label="Terminal">
  {#each game.logs as entry (entry.id)}
    <div class={entry.tone}><span>[{entry.time}]</span> {entry.text}</div>
  {/each}
</div>

<style>
  .logs {
    height: 100%;
    overflow-y: auto;
    padding: 8px 14px;
    font: 13px/1.6 var(--mono);
  }
  span {
    color: var(--muted);
  }
  .good {
    color: var(--green);
  }
  .story {
    color: var(--purple);
  }
  .warn {
    color: var(--orange);
  }
</style>
