"use client";

import { buttonVariants, Toggle, ToggleGroup } from "glowyx-ui";
import Link from "next/link";
import { type ReactNode, useRef, useState } from "react";

const widths = { full: "100%", tablet: "768px", phone: "360px" };
type Width = keyof typeof widths;

/**
 * A block running in a frame whose width you choose, or drag by its corner. A block lays itself
 * out by its own width, so the frame needs no iframe.
 */
export function BlockFrame({
  fullPage,
  label,
  children,
}: {
  /** The path of the page that shows the block alone. */
  fullPage: string;
  label: string;
  children: ReactNode;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<Width>("full");

  function choose(next: Width) {
    setWidth(next);
    // Dragging the corner writes a width that React doesn't know of.
    if (frame.current) frame.current.style.width = widths[next];
  }

  return (
    <div className="@container flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <ToggleGroup
          aria-label="Preview width"
          size="sm"
          // Only the widths that fit: the frame is never wider than the page's column.
          className="@max-sm:hidden flex-wrap"
          value={[width]}
          // Pressing the chosen width again sends no value: the frame goes back to that width.
          onValueChange={([next]) => choose((next as Width | undefined) ?? width)}
        >
          <Toggle value="full">Full</Toggle>
          {/* It stays while it is chosen or is the switch's one tab stop, or Tab would skip the switch. */}
          <Toggle value="tablet" className="@max-3xl:not-data-pressed:not-[[tabindex='0']]:hidden">
            Tablet 768
          </Toggle>
          <Toggle value="phone">Phone 360</Toggle>
        </ToggleGroup>
        <Link href={fullPage} className={buttonVariants({ variant: "outline", size: "sm" })}>
          Open full page
        </Link>
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset is for form controls */}
      <div
        ref={frame}
        role="group"
        aria-label={label}
        className="relative min-w-[min(20rem,100%)] max-w-full resize-x overflow-auto rounded-lg border border-border bg-background"
        style={{ width: widths[width] }}
      >
        {children}
      </div>
    </div>
  );
}
