<script lang="ts">
  import { onMount } from 'svelte';

  interface Props {
    /** Draws the image that loops vertically; called once. */
    draw: () => HTMLCanvasElement;
    /** 1 when things just became unreadable; rises slowly with output. */
    intensity: number;
    /** Pixels per second at intensity 1. */
    speed: number;
    /** Repeat the image in columns this wide; without it, one column fills the width. */
    columnWidth?: number;
    left?: number;
    /** Brightness added back after blurring: thin text needs more than solid shapes. */
    gain: number;
  }
  let { draw, intensity, speed, columnWidth, left = 0, gain }: Props = $props();

  const BLUR_STEPS = 14;

  let canvas: HTMLCanvasElement;
  let boost = 0;

  /** Called on each keystroke so typing stays visible in the flow. */
  export function pulse() {
    boost = Math.min(1, boost + 0.4);
  }

  /** Motion blur is baked once per intensity, so that a frame only copies a few images. */
  function smear(image: HTMLCanvasElement, length: number): HTMLCanvasElement {
    const blurred = document.createElement('canvas');
    blurred.width = image.width;
    blurred.height = image.height;
    const ctx = blurred.getContext('2d')!;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = gain / BLUR_STEPS;
    for (let i = 0; i < BLUR_STEPS; i++) {
      const y = (i / BLUR_STEPS) * length;
      ctx.drawImage(image, 0, y);
      ctx.drawImage(image, 0, y - image.height);
    }
    return blurred;
  }

  let image = $state.raw<HTMLCanvasElement>();
  const strip = $derived(image && smear(image, 30 + intensity * 45));

  onMount(() => {
    image = draw();
    const ctx = canvas.getContext('2d')!;
    let offset = 0;
    let last = performance.now();

    const resize = new ResizeObserver(() => {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    });
    resize.observe(canvas);

    let frame = requestAnimationFrame(function paint(now) {
      frame = requestAnimationFrame(paint);
      const seconds = Math.min(0.1, (now - last) / 1000);
      last = now;
      boost *= Math.exp(-5 * seconds);
      if (!strip) return;
      offset += speed * (0.6 + intensity * 0.4) * (1 + boost) * seconds;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 0.7 + boost * 0.3;
      const width = columnWidth ?? Math.max(1, canvas.width - left);
      for (let column = 0; left + column * width < canvas.width; column++) {
        // Columns drift at different speeds, like files written in parallel.
        const shift = offset * (1 - (column % 5) * 0.13) + column * 700;
        for (let y = -(shift % strip.height); y < canvas.height; y += strip.height) {
          ctx.drawImage(strip, left + column * width, y, width, strip.height);
        }
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
  });
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
</style>
