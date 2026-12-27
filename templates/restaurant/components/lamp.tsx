"use client";

import { cn } from "cn";
import { Button, useTheme, useThemeReveal } from "glowyx-ui";
import { lamp } from "@/content/words";

/** Lights the lamp or puts it out. The other look spreads over the page from what was pressed. */
function useLamp() {
  const { resolvedMode, setMode } = useTheme();
  const reveal = useThemeReveal({ duration: 700 });
  // The house begins with the night, and so does the page that the server sends.
  const isLit = resolvedMode !== "light";
  const press = (from: Element) => reveal(() => setMode(isLit ? "light" : "dark"), from);
  return { isLit, press };
}

/**
 * The lamp at the top of every page, on its cord. It is the switch between night and day, and it hangs in the
 * middle, so its place is the only one that a page has to leave free.
 */
export function Lamp({ className }: { className?: string }) {
  const { isLit, press } = useLamp();
  return (
    <Button
      variant="ghost"
      aria-label={lamp.name}
      aria-pressed={isLit}
      onClick={(event) => press(event.currentTarget)}
      className={cn(
        "group relative h-auto flex-col gap-0 rounded-b-3xl rounded-t-none px-6 pt-0 pb-3 hover:bg-transparent dark:hover:bg-transparent",
        className,
      )}
    >
      <span className="origin-top transition-transform duration-700 ease-out group-hover:motion-safe:rotate-2">
        <svg aria-hidden="true" viewBox="0 0 120 132" className="h-33! w-30!" fill="none">
          <path
            d="M60 0V76"
            stroke="currentColor"
            strokeWidth="1.5"
            className="text-foreground/55"
          />
          <ellipse
            cx="60"
            cy="119"
            rx="15"
            ry="8"
            className="fill-foreground/20 dark:fill-[#ffdc9a] dark:drop-shadow-[0_0_10px_#ffb84d]"
          />
          <path d="M54 76h12l3 9H51z" className="fill-foreground/70 dark:fill-[#6d5237]" />
          <path
            d="M51 84h18c22 3 35 16 37 33H14c2-17 15-30 37-33z"
            className="fill-[#2f4260] dark:fill-[#33455f]"
          />
          <path
            d="M44 89c-13 4-21 12-24 22"
            stroke="#fff"
            strokeOpacity=".28"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M13 118h94"
            strokeWidth="3"
            strokeLinecap="round"
            className="stroke-[#1f2e45] dark:stroke-[#ffcf85]"
          />
        </svg>
      </span>
      <span className="pointer-events-none absolute top-full rounded-full bg-popover px-3 py-1 text-popover-foreground text-xs opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        {isLit ? lamp.putOut : lamp.light}
      </span>
    </Button>
  );
}

/** The same in words, for the foot of a page: not everybody presses a lamp. */
export function LampSwitch() {
  const { isLit, press } = useLamp();
  return (
    <Button
      variant="outline"
      size="sm"
      className="noscript:hidden"
      onClick={(event) => press(event.currentTarget)}
    >
      {isLit ? lamp.putOut : lamp.light}
    </Button>
  );
}
