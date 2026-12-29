<script lang="ts">
  import { onMount } from 'svelte';
  import Debug from './ui/Debug.svelte';
  import Feature from './ui/Feature.svelte';
  import Hiring from './ui/Hiring.svelte';
  import NewGame from './ui/NewGame.svelte';
  import Panel from './ui/Panel.svelte';
  import Plugins from './ui/Plugins.svelte';
  import Prestige from './ui/Prestige.svelte';
  import TopBar from './ui/TopBar.svelte';
  import { game } from './ui/game.svelte';
  import { onkeydown, onmousedown } from './ui/keyboard';
  import { VIEWS, type ViewDef } from './ui/views';

  /** Shows the debug bar. Before the release: import.meta.env.DEV keeps it off the site. */
  const DEBUG = true;

  let currentId = $state('editor');
  const available = $derived(VIEWS.filter((v) => v.isAvailable(game.state)));
  // A prestige can take the open view away.
  const current = $derived(available.find((v) => v.id === currentId) ?? VIEWS[0]!);
  const View = $derived(current.component);

  function open(view: ViewDef) {
    currentId = view.id;
    game.markViewSeen(view.id);
  }

  onMount(() => game.start());
</script>

<svelte:window {onkeydown} {onmousedown} />

<div class={['app', { debugged: DEBUG }]}>
  {#if DEBUG}
    <Debug />
  {/if}
  <TopBar />
  <nav aria-label="Views">
    {#each available as view (view.id)}
      {@render viewButton(view)}
    {/each}
    <NewGame />
    <p class="motto">You are still needed.<br />For now.</p>
  </nav>
  <main>
    <!-- Shipping the project starts from an empty editor. -->
    {#key game.state.prestiges}
      <View />
    {/key}
    <Panel />
  </main>
  <aside>
    <!-- Plugins first: buttons that appear must not push the one about to be clicked. -->
    {#if current.id === 'agents'}
      <Hiring />
    {:else}
      <Plugins />
    {/if}
    <Feature />
    <Prestige />
  </aside>
</div>

{#snippet viewButton(view: ViewDef)}
  <button
    class={{ active: view === current, unseen: !game.state.seenViews.includes(view.id) }}
    aria-current={view === current ? 'page' : undefined}
    onclick={() => open(view)}
  >
    <span aria-hidden="true">{view.icon}</span>
    {view.label}
    {#if !game.state.seenViews.includes(view.id)}<b>New</b>{/if}
  </button>
{/snippet}

<style>
  .app {
    display: grid;
    grid-template: auto minmax(0, 1fr) / 200px minmax(0, 1fr) 330px;
    gap: 10px;
    height: 100vh;
    padding: 10px;
  }
  .debugged {
    grid-template-rows: auto auto minmax(0, 1fr);
  }
  nav {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  nav button {
    display: flex;
    gap: 10px;
    align-items: center;
    padding: 11px 12px;
    background: none;
    border: 0;
    border-left: 3px solid transparent;
    border-radius: 4px;
    text-align: left;
  }
  nav button:hover {
    background: var(--surface);
  }
  nav span {
    width: 24px;
    font-family: var(--mono);
    font-size: 13px;
  }
  nav .active {
    background: var(--raised);
    border-color: var(--blue);
  }
  nav .unseen {
    background: #3a2d5e;
    box-shadow: 0 0 0 1px var(--purple);
    animation: glow 1.6s ease-in-out infinite alternate;
  }
  nav b {
    margin-left: auto;
    color: var(--purple);
    font-size: 12px;
  }
  @keyframes glow {
    to {
      box-shadow: 0 0 14px 1px var(--purple);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    nav .unseen {
      animation: none;
    }
  }
  .motto {
    margin: 8px 12px 12px;
    color: var(--muted);
  }
  main {
    display: grid;
    grid-template-rows: minmax(190px, 1fr) 340px;
    gap: 10px;
    min-height: 0;
  }
  aside {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-height: 0;
    overflow-y: auto;
  }
  @media (max-width: 1050px) {
    .app {
      grid-template: none / minmax(0, 1fr);
      height: auto;
    }
    nav {
      flex-flow: row wrap;
    }
    .motto {
      display: none;
    }
    main {
      grid-template-rows: 300px 340px;
    }
    /* Shopping stays close to the editor on small screens. */
    aside {
      overflow: visible;
    }
  }
</style>
