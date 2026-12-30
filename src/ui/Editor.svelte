<script module lang="ts">
  import { CodeStream } from './codeStream.svelte';

  /** Kept outside the component so that visiting another view does not wipe the code. */
  let streams: CodeStream[] = [];
  let project = -1;
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import { codePerSecond, comboMultiplier, moneyPerSecond, openFiles } from '../engine/game';
  import { format, formatMoney } from '../engine/format';
  import { fileName } from './content';
  import { game } from './game.svelte';
  import { blurIntensity, calm, CODE_BLUR_FROM } from './motion';
  import SpeedBlur from './SpeedBlur.svelte';
  import { CODE_COLUMN, drawCode } from './strips';

  /** Text speed for players who asked their system for less motion. */
  const CALM = 40;

  // Shipping the project starts from empty files.
  if (project !== game.state.prestiges) {
    project = game.state.prestiges;
    streams = [];
  }
  const streamOf = (file: number) => (streams[file] ??= new CodeStream());

  let selected = $state(0);
  let view = $state<HTMLElement>();
  let animation = $state<SpeedBlur>();

  const s = $derived(game.state);
  const files = $derived(openFiles(s));
  // Submitting a feature closes files.
  const shown = $derived(Math.min(selected, files - 1));
  const stream = $derived(streamOf(shown));

  // Output grows exponentially: compress it so that the text speeds up for a good while.
  const compress = (code: number) => Math.min(code, 1e100) ** 0.42;
  const speed = $derived(3 * compress(codePerSecond(s).toNumber()));
  // One letter per keystroke until a keystroke is worth more than this many lines.
  const ONE_LETTER = 10;
  const charsPerKey = $derived(Math.max(1, compress(game.perKey.toNumber() / ONE_LETTER)));
  const blur = $derived(blurIntensity(s, CODE_BLUR_FROM));

  onMount(() => {
    let last = performance.now();
    let frame = requestAnimationFrame(function write(now) {
      const seconds = Math.min(1, (now - last) / 1000);
      last = now;
      if (!blur) stream.write((calm ? Math.min(speed, CALM) : speed) * seconds);
      frame = requestAnimationFrame(write);
    });
    const stopListening = game.onKey(() => {
      if (blur) animation?.pulse();
      else stream.write(Math.min(calm ? 8 : 400, charsPerKey));
    });
    return () => {
      cancelAnimationFrame(frame);
      stopListening();
    };
  });

  // The newest line always stays in view.
  $effect(() => {
    stream.lines;
    if (view) view.scrollTop = view.scrollHeight;
  });
</script>

<section class="card">
  <div class="tabs" role="group" aria-label="Open files">
    {#each { length: files }, i}
      <button class={{ current: i === shown }} aria-pressed={i === shown} onclick={() => (selected = i)}>
        <b>TS</b>
        {fileName(i)}
      </button>
    {/each}
  </div>
  <div class="editor">
    {#if blur}
      <SpeedBlur
        bind:this={animation}
        draw={drawCode}
        intensity={blur}
        speed={2300}
        gain={5}
        columnWidth={CODE_COLUMN}
        left={62}
      />
    {:else}
      <div class="code" bind:this={view} aria-hidden="true">
        {#each stream.lines as line, i (line.number)}
          <div class="line"
            ><span class="gutter">{line.number}</span>{#each line.tokens as token, j (j)}<span
                class={token.kind}>{token.text}</span
              >{/each}{#if i === stream.lines.length - 1}<span class="caret"></span>{/if}</div
          >
        {/each}
      </div>
    {/if}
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
    overflow-x: auto;
    scrollbar-width: thin;
    scrollbar-color: var(--line) transparent;
    border-bottom: 1px solid var(--line);
  }
  .tabs button {
    flex-shrink: 0;
    padding: 9px 16px;
    background: none;
    border: 0;
    border-top: 2px solid transparent;
    border-right: 1px solid var(--line);
    color: var(--muted);
  }
  .tabs .current {
    background: var(--raised);
    border-top-color: var(--blue);
    color: var(--text);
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
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  .code {
    position: absolute;
    inset: 0;
    /* Not scrollable by hand: there is nothing to go back to. */
    overflow: hidden;
    padding: 12px 0;
    font: 14px/1.6 var(--mono);
  }
  .line {
    min-height: 1.6em;
    white-space: pre;
  }
  .gutter {
    display: inline-block;
    width: 44px;
    margin-right: 18px;
    color: var(--muted);
    text-align: right;
  }
  .caret {
    display: inline-block;
    width: 2px;
    height: 1.1em;
    background: var(--blue);
    vertical-align: text-bottom;
  }
  .live {
    position: absolute;
    top: 12px;
    right: 12px;
    display: flex;
    flex-direction: column;
    padding: 8px 14px;
    text-align: right;
  }
  .live strong {
    color: var(--green);
    font-size: 17px;
  }
  .combo {
    color: var(--orange);
  }
  .keyword {
    color: #c792ea;
  }
  .string {
    color: #f0a77b;
  }
  .call {
    color: #f3d98b;
  }
  .number {
    color: #9bdc8f;
  }
  .comment {
    color: #7f9474;
  }
</style>
