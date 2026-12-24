"use client";

import { buttonVariants, Toggle, ToggleGroup } from "glowyx-ui";
import { type CSSProperties, useState } from "react";
import { withBasePath } from "./base-path";
import { SiteLink } from "./site-link";
import { useWidth } from "./use-width";

const screens = {
  desktop: { title: "Desktop 1280", width: 1280, height: 800 },
  tablet: { title: "Tablet 768", width: 768, height: 1024 },
  phone: { title: "Phone 360", width: 360, height: 740 },
} as const;
type Screen = keyof typeof screens;

/**
 * A block on a screen whose width you choose. It is the page that shows the block alone, in a frame:
 * so what follows the window's size does so here too, and this page doesn't carry the block's code.
 * A screen wider than the column is drawn smaller, as a whole.
 */
export function BlockFrame({ fullPage, label }: { fullPage: string; label: string }) {
  const [screen, setScreen] = useState<Screen>("desktop");
  const [box, boxWidth] = useWidth<HTMLDivElement>();
  const { width, height } = screens[screen];

  return (
    <div className="@container flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <ToggleGroup
          aria-label="Preview width"
          size="sm"
          className="@max-sm:hidden"
          value={[screen]}
          // Pressing the chosen screen again sends no value, and changes nothing.
          onValueChange={([next]) => setScreen((before) => next ?? before)}
        >
          {(Object.keys(screens) as Screen[]).map((name) => (
            <Toggle key={name} value={name}>
              {screens[name].title}
            </Toggle>
          ))}
        </ToggleGroup>
        <SiteLink href={fullPage} className={buttonVariants({ variant: "outline", size: "sm" })}>
          Open full page
        </SiteLink>
      </div>
      {/* The stylesheet sizes it, so nothing below moves once the script has measured it. A column as
          narrow as a phone gets no screen to shrink, but the block at the column's own width. */}
      <div
        ref={box}
        className="relative h-[46rem] overflow-hidden rounded-lg border border-border bg-background @sm:aspect-(--screen) @sm:h-auto"
        style={
          { maxWidth: width, "--screen": `${width} / ${height}` } as CSSProperties & {
            "--screen": string;
          }
        }
      >
        <iframe
          src={withBasePath(fullPage)}
          title={label}
          loading="lazy"
          className="absolute start-0 top-0 h-full w-full origin-top-left @sm:h-(--height) @sm:w-(--width) @sm:scale-(--scale)"
          style={
            {
              "--width": `${width}px`,
              "--height": `${height}px`,
              "--scale": boxWidth ? Math.min(1, boxWidth / width) : 1,
            } as CSSProperties & Record<"--width" | "--height" | "--scale", string | number>
          }
        />
      </div>
    </div>
  );
}
