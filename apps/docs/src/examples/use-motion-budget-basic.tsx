"use client";

import { type MotionBudget, MotionScope, PauseMotionButton, useMotionBudget } from "glowyx-ui";

const drops = Array.from({ length: 24 }, (_, at) => ({
  left: `${(at * 37) % 100}%`,
  delay: `${-((at * 13) % 20) / 10}s`,
}));

const count: Record<MotionBudget, number> = { full: 24, less: 6, still: 0 };

const words: Record<MotionBudget, string> = {
  full: "All 24 drops: this device has enough to spare.",
  less: "Six drops: the battery is low, data is saved or the page can't keep up.",
  still: "No rain: you have asked for less motion, here or in your system.",
};

function Rain() {
  const budget = useMotionBudget();

  return (
    <>
      <div className="relative h-40 overflow-hidden rounded-lg border border-border bg-muted">
        <style>{"@keyframes budget-rain { to { transform: translateY(12rem); } }"}</style>
        {drops.slice(0, count[budget]).map(({ left, delay }) => (
          <span
            key={left}
            aria-hidden="true"
            className="absolute -top-6 h-5 w-0.5 rounded-full bg-primary forced-colors:bg-[CanvasText]"
            style={{ left, animation: `budget-rain 2s linear ${delay} infinite` }}
          />
        ))}
        <p className="absolute inset-x-0 bottom-0 bg-muted py-3 text-center font-medium">
          Rain until noon
        </p>
      </div>
      <p className="text-muted-foreground text-sm">{words[budget]}</p>
    </>
  );
}

export default function UseMotionBudgetBasic() {
  return (
    <MotionScope>
      <div className="flex w-full max-w-md flex-col items-stretch gap-3">
        <Rain />
        <PauseMotionButton className="self-start" />
      </div>
    </MotionScope>
  );
}
