<script lang="ts">
  import type { Component } from 'svelte';
  import { hasBugs, hasProjectManagement, hasPrompt, openBugs } from '../engine/game';
  import type { GameState } from '../engine/state';
  import { game } from './game.svelte';
  import Pipeline from './Pipeline.svelte';
  import Prompt from './Prompt.svelte';
  import Problems from './Problems.svelte';
  import Terminal from './Terminal.svelte';

  interface Tab {
    id: string;
    label: string;
    component: Component;
    /** The tab stays hidden until this is true. */
    isAvailable: (s: GameState) => boolean;
    /** Count shown next to the label; hidden at zero. */
    badge?: (s: GameState) => number;
    /** Highlighted until first opened, like a new view. */
    announced?: boolean;
  }

  const TABS: Tab[] = [
    { id: 'terminal', label: 'Terminal', component: Terminal, isAvailable: () => true },
    { id: 'prompt', label: 'Prompt', component: Prompt, isAvailable: hasPrompt, announced: true },
    {
      id: 'pipeline',
      label: 'Project Pipeline',
      component: Pipeline,
      isAvailable: hasProjectManagement,
    },
    { id: 'problems', label: 'Problems', component: Problems, isAvailable: hasBugs, badge: openBugs },
  ];

  let currentId = $state('terminal');
  const tabs = $derived(TABS.filter((t) => t.isAvailable(game.state)));
  const current = $derived(tabs.find((t) => t.id === currentId) ?? TABS[0]!);
  const Content = $derived(current.component);
  const isNew = (tab: Tab) => !!tab.announced && !game.state.seenViews.includes(tab.id);

  function open(tab: Tab) {
    currentId = tab.id;
    if (tab.announced) game.markViewSeen(tab.id);
  }
</script>

<section class="card">
  <div class="tabs" role="group" aria-label="Panel">
    {#each tabs as tab (tab.id)}
      <button
        class={{ current: tab === current, unseen: isNew(tab) }}
        aria-pressed={tab === current}
        onclick={() => open(tab)}
      >
        {tab.label}
        {#if isNew(tab)}<b class="new">New</b>{/if}
        {#if tab.badge?.(game.state)}<b class="num">{tab.badge(game.state)}</b>{/if}
      </button>
    {/each}
  </div>
  <div class="content"><Content /></div>
</section>

<style>
  section {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .tabs {
    display: flex;
    gap: 4px;
    padding: 0 8px;
    border-bottom: 1px solid var(--line);
  }
  button {
    padding: 9px 10px 7px;
    background: none;
    border: 0;
    border-bottom: 2px solid transparent;
    color: var(--muted);
  }
  button:hover {
    color: var(--text);
  }
  b {
    margin-left: 4px;
    padding: 1px 7px;
    background: #7d2b38;
    border-radius: 9px;
    color: var(--text);
    font-size: 12px;
  }
  .current {
    border-color: var(--blue);
    color: var(--text);
  }
  .unseen {
    background: #3a2d5e;
    border-radius: 4px 4px 0 0;
    box-shadow: 0 0 0 1px var(--purple);
    color: var(--text);
    animation: glow 1.6s ease-in-out infinite alternate;
  }
  .new {
    padding: 0;
    background: none;
    color: var(--purple);
  }
  @keyframes glow {
    to {
      box-shadow: 0 0 14px 1px var(--purple);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .unseen {
      animation: none;
    }
  }
  .content {
    flex: 1;
    min-height: 0;
  }
</style>
