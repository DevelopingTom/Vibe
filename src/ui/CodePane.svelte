<script module lang="ts">
  import { CodeStream } from './codeStream.svelte';

  /** Kept outside the component so that visiting another view does not wipe the code. */
  let streams: CodeStream[] = [];
  let project = -1;

  function streamOf(file: number, currentProject: number): CodeStream {
    // Shipping the project starts from empty files.
    if (project !== currentProject) {
      project = currentProject;
      streams = [];
    }
    return (streams[file] ??= new CodeStream());
  }
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import { codePerSecond } from '../engine/game';
  import { fileName } from './content';
  import { game } from './game.svelte';
  import { blurIntensity, calm, CODE_BLUR_FROM } from './motion';
  import SpeedBlur from './SpeedBlur.svelte';
  import { CODE_COLUMN, drawCode } from './strips';

  interface Props {
    file: number;
    /** Position in the split editor, from the left. */
    position: number;
    /** What the player types goes here. */
    focused: boolean;
    /** Shares the editor with other files. */
    split: boolean;
    onfocus: () => void;
  }
  let { file, position, focused, split, onfocus }: Props = $props();

  /** Text speed for players who asked their system for less motion. */
  const CALM = 40;
  /** One letter per keystroke until a keystroke is worth more than this many lines. */
  const ONE_LETTER = 0.15;
  /** Characters per second when one line per second is written. */
  const TEXT_SPEED = 17.5;

  let view = $state<HTMLElement>();
  let animation = $state<SpeedBlur>();

  const s = $derived(game.state);
  const stream = $derived(streamOf(file, s.prestiges));

  // Output grows exponentially: compress it so that the text speeds up for a good while.
  const compress = (code: number) => Math.min(code, 1e100) ** 0.42;
  const speed = $derived(TEXT_SPEED * compress(codePerSecond(s).toNumber()));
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
      if (!focused) return;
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

<!-- A click anywhere in the file focuses it; the keyboard goes through the title. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class={['pane', { split, focused }]} onclick={onfocus}>
  <button class="title" aria-pressed={focused} disabled={!split}>
    <b>TS</b>
    {fileName(file)}
  </button>
  <div class="body">
    {#if blur}
      <!-- Each file flows at its own speed, or they would move as one. -->
      <SpeedBlur
        bind:this={animation}
        draw={drawCode}
        intensity={blur}
        speed={2300 * (1 - position * 0.13)}
        gain={5}
        columnWidth={CODE_COLUMN}
        left={split ? 42 : 62}
      />
    {:else}
      <div class="code" bind:this={view} aria-hidden="true">
        {#each stream.lines as line, i (line.number)}
          <div class="line"
            ><span class="gutter">{line.number}</span>{#each line.tokens as token, j (j)}<span
                class={token.kind}>{token.text}</span
              >{/each}{#if focused && i === stream.lines.length - 1}<span class="caret"></span>{/if}</div
          >
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .pane {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }
  .pane + :global(.pane) {
    border-left: 1px solid var(--line);
  }
  .title {
    padding: 9px 16px;
    overflow: hidden;
    background: none;
    border: 0;
    border-top: 2px solid transparent;
    border-bottom: 1px solid var(--line);
    color: var(--muted);
    text-align: left;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .title:disabled {
    cursor: default;
  }
  .title:focus-visible {
    outline-offset: -2px;
  }
  .focused .title {
    background: var(--raised);
    border-top-color: var(--blue);
    color: var(--text);
  }
  .title b {
    color: var(--blue);
    font-size: 12px;
  }
  .body {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: hidden;
    transition: opacity 0.15s;
  }
  .split .body {
    cursor: text;
    user-select: none;
  }
  /* Like a real editor: the files in the background step back. */
  .split:not(.focused) .body {
    opacity: 0.5;
  }
  .split:not(.focused):hover .body {
    opacity: 0.75;
  }
  .code {
    position: absolute;
    inset: 0;
    /* Not scrollable by hand: there is nothing to go back to. */
    overflow: hidden;
    padding: 12px 0;
    font: 14px/1.6 var(--mono);
  }
  .split .code {
    font-size: 12px;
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
  .split .gutter {
    width: 32px;
    margin-right: 10px;
  }
  .caret {
    display: inline-block;
    width: 2px;
    height: 1.1em;
    background: var(--blue);
    vertical-align: text-bottom;
    animation: blink 1.1s steps(1) infinite;
  }
  @keyframes blink {
    50% {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .caret {
      animation: none;
    }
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
