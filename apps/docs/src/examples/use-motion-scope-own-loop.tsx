"use client";

import {
  Button,
  MotionScopeContext,
  useInView,
  useMotionScope,
  usePageVisible,
  useReducedMotion,
} from "glowyx-ui";
import { useEffect, useMemo, useRef, useState } from "react";

/** Three swells, `time` seconds after the start. */
function draw(canvas: HTMLCanvasElement, time: number) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const { clientWidth: width, clientHeight: height } = canvas;
  const ratio = window.devicePixelRatio;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  context.scale(ratio, ratio);
  context.strokeStyle = getComputedStyle(canvas).color;
  context.lineWidth = 1.5;
  for (const swell of [0, 1, 2]) {
    context.globalAlpha = 1 - swell * 0.3;
    context.beginPath();
    for (let x = 0; x <= width; x += 4) {
      const lift = Math.sin(x / 60 + time * (0.8 - swell * 0.2) + swell * 2);
      context.lineTo(x, height / 2 + swell * 14 + lift * 12);
    }
    context.stroke();
  }
}

function Tide() {
  const ref = useRef<HTMLCanvasElement>(null);
  const time = useRef(0);
  const paused = useMotionScope()?.paused === true;
  const reduced = useReducedMotion();
  const inView = useInView(ref);
  const visible = usePageVisible();
  const running = inView && visible && !paused && !reduced;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    // Draws now, and again at another size, also while it stands still.
    const observer = new ResizeObserver(() => draw(canvas, time.current));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !running) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      // Counted here and not read from a clock, so that it goes on from where it stopped.
      time.current += Math.max(0, now - last) / 1000;
      last = now;
      draw(canvas, time.current);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [running]);

  return (
    <div aria-hidden="true">
      <canvas ref={ref} className="block h-24 w-full text-primary" />
    </div>
  );
}

export default function UseMotionScopeOwnLoop() {
  const [paused, setPaused] = useState(false);
  const scope = useMemo(() => ({ paused, setPaused }), [paused]);
  return (
    <MotionScopeContext.Provider value={scope}>
      <section className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold">High water at 14:20</h3>
          <Button
            variant="outline"
            size="sm"
            className="motion-reduce:hidden"
            onClick={() => setPaused(!paused)}
          >
            {paused ? "Resume motion" : "Pause motion"}
          </Button>
        </div>
        <Tide />
        <p className="text-muted-foreground text-sm">
          The ferry leaves from the outer pier for an hour before and after.
        </p>
      </section>
    </MotionScopeContext.Provider>
  );
}
