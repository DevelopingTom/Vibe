<script module lang="ts">
  /** Kept outside the component so that visiting another tab does not lose the conversation. */
  let conversation = $state({ sent: 0, typed: 0 });
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import { CONFIG } from '../engine/config';
  import { format } from '../engine/format';
  import { PROMPTS } from './content';
  import { game } from './game.svelte';

  /** Exchanges that stay on screen. */
  const KEPT = 12;

  const at = (index: number) => PROMPTS[index % PROMPTS.length]!;
  const current = $derived(at(conversation.sent));
  const history = $derived(
    Array.from({ length: Math.min(KEPT, conversation.sent) }, (_, i) => {
      const index = conversation.sent - Math.min(KEPT, conversation.sent) + i;
      return { index, ...at(index) };
    }),
  );
  let list = $state<HTMLElement>();

  onMount(() => {
    // Keystrokes go to the AI for as long as this tab is open.
    game.prompting = true;
    const stopListening = game.onKey(() => {
      if (conversation.typed < current.ask.length) conversation.typed++;
      else conversation = { sent: conversation.sent + 1, typed: 0 };
    });
    return () => {
      game.prompting = false;
      stopListening();
    };
  });

  $effect(() => {
    conversation.sent;
    if (list) list.scrollTop = list.scrollHeight;
  });
</script>

<div class="prompt">
  <div class="history" bind:this={list} role="log" aria-label="Conversation with the AI">
    {#each history as { index, ask, reply } (index)}
      <p><b>you</b> {ask}</p>
      <p class="reply"><b>ai</b> {reply}</p>
    {:else}
      <p class="reply"><b>ai</b> Hi! Type anything. I will take it from there.</p>
    {/each}
  </div>
  <div class="input">
    <span class="text" aria-hidden="true">
      <b>&gt;</b> {current.ask.slice(0, conversation.typed)}<span class="caret"></span>
    </span>
    <small class="num">Keys ×{CONFIG.promptMultiplier}: +{format(game.perKey)} per key</small>
  </div>
</div>

<style>
  .prompt {
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: 8px 14px 12px;
    font: 13px/1.6 var(--mono);
  }
  .history {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
  .reply {
    margin-bottom: 6px;
    color: var(--purple);
  }
  b {
    color: var(--muted);
    font-weight: 400;
  }
  .input {
    display: flex;
    gap: 12px;
    align-items: baseline;
    justify-content: space-between;
    padding: 8px 12px;
    background: var(--raised);
    border: 1px solid var(--purple);
    border-radius: 6px;
  }
  .text {
    white-space: pre-wrap;
  }
  .input small {
    flex-shrink: 0;
    color: var(--purple);
  }
  .caret {
    display: inline-block;
    width: 2px;
    height: 1.1em;
    background: var(--purple);
    vertical-align: text-bottom;
  }
</style>
