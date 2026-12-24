"use client";

import { type KeyboardEvent, memo, type RefObject, useState } from "react";
import { SiteLink } from "../site-link";
import { cssColor, inside, type Look, type Shapes } from "./art";
import { iconAt } from "./keys";
import type { IconName } from "./rows";

/** Icons under a heading. */
export interface IconGroup {
  id: string;
  title: string;
  icons: readonly IconName[];
  /** The page that has these alone. */
  href?: string;
  /** The heading is for screen readers alone. */
  quiet?: boolean;
}

/**
 * The classes of all cells, once on their list: written on each of a thousand, they would weigh more
 * than the names. Every box has its size from the start, so nothing moves when icons are drawn, and
 * the browser leaves out what is far from the window.
 */
const listClass = [
  "grid grid-cols-[repeat(auto-fill,minmax(min(100%,5.75rem),1fr))] overflow-hidden rounded-lg border border-border",
  "[&>li]:-me-px [&>li]:-mb-px [&>li]:h-[calc(var(--icon)+4.75rem)] [&>li]:border-border [&>li]:border-e [&>li]:border-b [&>li]:[content-visibility:auto]",
  "[&_button]:grid [&_button]:size-full [&_button]:cursor-pointer [&_button]:grid-rows-[1fr_2rem] [&_button]:justify-items-center [&_button]:gap-2 [&_button]:px-1 [&_button]:pt-3 [&_button]:pb-2 [&_button]:text-muted-foreground [&_button]:text-xs [&_button]:leading-4",
  "[&_button]:scroll-mt-20 @2xl:[&_button]:scroll-mt-40 [&_button]:scroll-mb-6",
  "[&_button:hover]:bg-muted [&_button:hover]:text-foreground [&_button:focus-visible]:outline-hidden [&_button:focus-visible]:ring-[3px] [&_button:focus-visible]:ring-ring [&_button:focus-visible]:ring-inset forced-colors:[&_button:focus-visible]:outline-2 forced-colors:[&_button:focus-visible]:-outline-offset-2",
  "[&_svg]:size-(--icon) [&_svg]:self-center [&_svg]:text-(--ink) [&_svg]:fill-none",
  "[&_span]:line-clamp-2 [&_span]:w-full [&_span]:wrap-anywhere [&_span]:text-center",
].join(" ");

const Cell = memo(function Cell({
  id,
  title,
  mirror,
  drawn: given,
  reachable,
}: {
  id: string;
  title: string;
  mirror: boolean;
  drawn: string | undefined;
  reachable: boolean;
}) {
  // Only what the server drew. From then on use-shapes.ts writes there, and React keeps out.
  const [drawn] = useState(given);
  return (
    <li>
      <button type="button" data-icon={id} tabIndex={reachable ? 0 : -1}>
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className={mirror ? "rtl:-scale-x-100" : undefined}
          // biome-ignore lint/security/noDangerouslySetInnerHtml: paths of our own drawings
          dangerouslySetInnerHTML={drawn ? { __html: drawn } : undefined}
        />
        <span>{title}</span>
      </button>
    </li>
  );
});

/** Every icon of the groups, as a button with its name. One Tab stop: the arrow keys move from there. */
export function IconGrid({
  root,
  groups,
  first,
  look,
  onOpen,
  onWarm,
}: {
  root: RefObject<HTMLDivElement | null>;
  groups: readonly IconGroup[];
  /** The shapes that stand in the HTML. */
  first: Shapes | undefined;
  look: Look;
  onOpen: (id: string) => void;
  /** Somebody points at an icon, or reaches one: soon it may be opened. */
  onWarm: () => void;
}) {
  const [active, setActive] = useState<string>();
  const there = groups.some(({ icons }) => icons.some(([id]) => id === active));
  const stop = there ? active : groups[0]?.icons[0]?.[0];
  const iconOf = (target: EventTarget) =>
    (target as Element).closest<HTMLElement>("[data-icon]") ?? undefined;

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const from = iconOf(event.target);
    if (!from || event.altKey || event.shiftKey) return;
    const to = iconAt(event.currentTarget, from, event);
    if (!to) return;
    event.preventDefault();
    to.focus();
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the buttons in it take the keys and the clicks, and this hears them for all
    <div
      ref={root}
      className="flex flex-col gap-10"
      style={
        {
          "--icon": `${look.size}px`,
          "--ink":
            cssColor(look.color) === "currentColor" ? "var(--foreground)" : cssColor(look.color),
          ...(look.tone && { "--glowyx-icon-tone": look.tone / 100 }),
        } as React.CSSProperties
      }
      onClick={(event) => {
        const id = iconOf(event.target)?.dataset.icon;
        if (id) onOpen(id);
      }}
      onFocus={(event) => {
        const id = iconOf(event.target)?.dataset.icon;
        if (id) setActive(id);
        onWarm();
      }}
      onPointerOver={onWarm}
      onKeyDown={move}
    >
      {groups.map(({ id, title, icons, href, quiet }) => (
        <section key={id} aria-labelledby={id} className="flex flex-col gap-3">
          <h2
            id={id}
            className={
              quiet
                ? "sr-only"
                : "flex @2xl:scroll-mt-40 scroll-mt-20 items-baseline gap-2 font-semibold text-lg"
            }
          >
            {href ? (
              <SiteLink
                href={href}
                className="rounded-sm decoration-border underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                {title}
              </SiteLink>
            ) : (
              title
            )}
            <span className="font-normal text-muted-foreground text-sm tabular-nums">
              {icons.length}
            </span>
          </h2>
          <ul className={listClass}>
            {icons.map(([icon, name, mirror]) => (
              <Cell
                key={icon}
                id={icon}
                title={name}
                mirror={mirror === 1}
                drawn={first?.[icon] && inside(first[icon])}
                reachable={icon === stop}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
