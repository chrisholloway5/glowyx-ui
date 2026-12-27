"use client";

import { cn } from "cn";
import {
  buttonVariants,
  Navbar,
  type NavbarProps,
  Popover,
  PopoverContent,
  PopoverTrigger,
  useEdgeInset,
  useScrollSpy,
} from "glowyx-ui";
import { ChevronUpIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  action as ourAction,
  brand as ourBrand,
  labels as ourLabels,
  logoWidth as ourLogoWidth,
  parts as ourParts,
  type PagePart,
} from "./site-header-one-page-data";

type Action = { label: string; href: string } | null;

export interface SiteHeaderOnePageProps
  extends Omit<NavbarProps, "path" | "children" | "width" | "variant"> {
  /** "floating" isn't one of them: it is too narrow for the links. */
  variant?: "plain" | "line" | "clear";
  brand?: ReactNode;
  /** How wide the logo is, in rem. The links have the room that it leaves. */
  logoWidth?: number;
  /** Where the logo leads. */
  home?: string;
  /** Three to six, in the order in which they stand on the page. */
  parts?: readonly PagePart[];
  action?: Action;
  /**
   * The `id` of the button that the opening of the page has for the same thing. While that is in sight, the
   * one in the bar stays away, and its place stays free.
   */
  opening?: string;
  labels?: Partial<typeof ourLabels>;
}

export interface SiteHeaderOnePageBarProps
  extends Omit<ComponentPropsWithoutRef<"nav">, "children"> {
  /** Those of the header. */
  parts?: readonly PagePart[];
  labels?: Partial<typeof ourLabels>;
}

/** The windows from which all parts stand in the bar. Below, a bar at the foot says where people are. */
const widths = [
  { from: 48, name: "md", links: "max-md:hidden" },
  { from: 64, name: "lg", links: "max-lg:hidden" },
  { from: 80, name: "xl", links: "max-xl:hidden" },
] as const;
const never = { name: undefined, links: "hidden" };

/** The bar goes by what the header says of itself, so that the links are always in one of the two. */
const barGoes =
  "[body:has([data-links-from=md])_&]:md:hidden [body:has([data-links-from=lg])_&]:lg:hidden [body:has([data-links-from=xl])_&]:xl:hidden";

/** How wide letters are, in parts of the font's size: an i, an M, a Chinese letter, a capital, all others. */
const letters: readonly [RegExp, number][] = [
  [/[\s.,:;'’!|()ijlfrtIїі]/, 0.35],
  [/[mwMW@&ШЩЖЮЫФМшщжюыфмώω]/, 0.9],
  [/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/, 1.02],
  [/\p{Lu}/u, 0.7],
  [/[\u0370-\u04ff]/, 0.6],
  [/[\s\S]/u, 0.57],
];

/** About how many rem some words take, so that the server knows it too. */
const room = (words = "") =>
  0.875 *
  Array.from(words).reduce(
    (sum, letter) => sum + (letters.find(([kind]) => kind.test(letter))?.[1] ?? 0),
    0,
  );

/** The width from which the links stand in the header, worked out from their words: a server knows it too. */
function placeOf(parts: readonly PagePart[], action: Action, logo: number) {
  const links = parts.reduce((sum, { label }) => sum + room(label) + 1.75, 0);
  const button = action ? room(action.label) + 2 : 0;
  // From 64 rem on the links are in the middle, and need as much on one side as on the other.
  const fits = ({ from }: { from: number }) =>
    from >= links + 6 + (from < 64 ? logo + button : 2 * Math.max(logo, button));
  return widths.find(fits) ?? never;
}

/** The part where people are, and what a link to one does. */
function useParts(parts: readonly PagePart[], onGo?: () => void) {
  // Each part would be a step of the way back otherwise, and nobody got off the page.
  const { active, goTo } = useScrollSpy({ ids: parts.map(({ id }) => id), hash: "replace" });
  /** A press for a new tab stays the browser's, as does one to a part that isn't there. */
  const go = (id: string) => (event: MouseEvent) => {
    const held = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (held || !document.getElementById(id)) return;
    event.preventDefault();
    onGo?.();
    goTo(id);
  };
  return { active, go };
}

const focus =
  "rounded-sm focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-2";

/** The head of a page that has everything on it: links to its parts, and the action when it is needed. */
export function SiteHeaderOnePage({
  brand = ourBrand,
  logoWidth = ourLogoWidth,
  home = "#top",
  parts = ourParts,
  action = ourAction,
  opening,
  labels: ownLabels,
  ...props
}: SiteHeaderOnePageProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { active, go } = useParts(parts);
  const isNeeded = useIsOutOfSight(opening);
  const { name, links } = placeOf(parts, action, brand ? logoWidth : 0);
  if (!brand && !action && parts.length === 0) return null;

  return (
    <Navbar height="lg" {...props} data-links-from={name}>
      <div className="flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-1 py-1 sm:gap-x-6">
        {brand && (
          <div className="min-w-0 max-w-full shrink grow lg:flex-[1_1_0]">
            <a href={home} className={cn("block w-fit max-w-full", focus)}>
              {brand}
              <span className="sr-only">, {labels.home}</span>
            </a>
          </div>
        )}
        {parts.length > 0 && (
          // Without a script the bar at the foot can't open, so the links stand here on a phone too.
          <nav
            aria-label={labels.parts}
            className={cn("min-w-0 noscript:order-last noscript:block! noscript:max-w-full", links)}
          >
            <ul className="m-0 flex list-none flex-wrap gap-x-7 p-0 text-sm">
              {parts.map(({ id, label }) => {
                const isHere = id === active;
                return (
                  <li key={id}>
                    <a
                      href={`#${id}`}
                      onClick={go(id)}
                      aria-current={isHere ? "true" : undefined}
                      className={cn(
                        "relative flex min-h-11 items-center font-medium transition-colors duration-200 hover:text-foreground motion-reduce:transition-none",
                        "after:absolute after:inset-x-0 after:bottom-1.5 after:origin-left after:border-primary after:border-t-2 after:transition-transform after:duration-200 rtl:after:origin-right motion-reduce:after:transition-none",
                        isHere ? "text-foreground" : "text-muted-foreground after:scale-x-0",
                        focus,
                      )}
                    >
                      {label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
        {action && (
          <div className="ms-auto flex min-w-0 justify-end lg:flex-[1_1_0]">
            <a
              href={action.href}
              // Its place is kept, so that the links don't move when it comes.
              className={cn(
                buttonVariants({ size: "sm" }),
                "transition-[opacity,visibility] duration-200 motion-reduce:transition-none pointer-coarse:min-h-11",
                "max-sm:wrap-anywhere max-sm:h-auto max-sm:min-h-9 max-sm:max-w-full max-sm:whitespace-normal max-sm:py-1.5 max-sm:text-center",
                !isNeeded && "invisible opacity-0 noscript:visible noscript:opacity-100",
              )}
            >
              {action.label}
            </a>
          </div>
        )}
      </div>
    </Navbar>
  );
}

/**
 * For phones, where the header has no room for the links: says which part people are in, and opens the
 * list of all near the thumb. It comes last on the page, after the footer, and sticks to the window's
 * foot. So it has its own room at the end, and lies over nothing there.
 */
export function SiteHeaderOnePageBar({
  parts = ourParts,
  labels: ownLabels,
  className,
  ...props
}: SiteHeaderOnePageBarProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const [isOpen, setIsOpen] = useState(false);
  const wasChosen = useRef(false);
  const { active, go } = useParts(parts, () => {
    wasChosen.current = true;
    setIsOpen(false);
  });
  const edge = useEdgeInset("bottom", { active: parts.length > 0 });

  const at = parts.findIndex(({ id }) => id === active);
  if (parts.length === 0) return null;
  return (
    <nav
      aria-label={labels.place}
      {...props}
      ref={edge}
      className={cn(
        "@container/foot sticky bottom-(--glowyx-inset-before,0px) z-40 border-border border-t bg-background pb-[env(safe-area-inset-bottom,0px)] text-foreground noscript:hidden print:hidden",
        // What is in it has the focus where it is: the page doesn't scroll to clear it of the bar itself.
        "**:scroll-mb-[calc(-1.75rem-var(--glowyx-inset-bottom,0px))]",
        barGoes,
        className,
      )}
    >
      <Popover
        open={isOpen}
        onOpenChange={(next) => {
          wasChosen.current = false;
          setIsOpen(next);
        }}
      >
        <PopoverTrigger
          render={<button type="button" />}
          className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-start text-sm focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:-outline-offset-3 sm:px-6"
        >
          {/* One piece for each part. The words beside them say the same. */}
          <span aria-hidden="true" className="flex shrink-0 gap-1 @max-[15rem]/foot:hidden">
            {parts.map(({ id }, index) => (
              <span
                key={id}
                className={cn(
                  "h-4 border-s-2 transition-colors duration-200 motion-reduce:transition-none",
                  index <= at
                    ? "border-primary"
                    : "border-foreground/20 forced-colors:border-[GrayText]",
                )}
              />
            ))}
          </span>
          <span className="min-w-0 grow font-semibold wrap-anywhere">
            {parts[at]?.label ?? labels.start}
          </span>{" "}
          {at >= 0 && (
            // It goes the way of its own language, and not of the page's.
            <bdi className="shrink-0 text-muted-foreground tabular-nums">
              {labels.position(at + 1, parts.length)}
            </bdi>
          )}
          <ChevronUpIcon
            aria-hidden="true"
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none",
              isOpen && "rotate-180",
            )}
          />
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="start"
          size="trigger"
          // A little above the bar, and below the header: what gets the focus nearer to them would move the page.
          sideOffset={14}
          className="max-h-[min(var(--available-height),100dvh-var(--glowyx-inset-top,0px)-var(--glowyx-inset-bottom,0px)-2.25rem)] max-w-[min(24rem,var(--available-width))]"
          padding="none"
          aria-label={labels.parts}
          // After a choice the focus belongs to the part, and to the button after Escape.
          finalFocus={() => !wasChosen.current}
        >
          <ol className="m-0 list-none p-1.5">
            {parts.map(({ id, label }, index) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  onClick={go(id)}
                  aria-current={id === active ? "true" : undefined}
                  className="flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-accent focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:-outline-offset-2 aria-[current]:font-semibold"
                >
                  <span
                    aria-hidden="true"
                    className="w-4 shrink-0 text-end text-muted-foreground tabular-nums"
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0 wrap-anywhere">{label}</span>
                </a>
              </li>
            ))}
          </ol>
        </PopoverContent>
      </Popover>
    </nav>
  );
}

/** Whether the element with this id has left the window, or was never there. */
function useIsOutOfSight(id: string | undefined): boolean {
  const [isOut, setIsOut] = useState(!id);
  useEffect(() => {
    const element = id ? document.getElementById(id) : null;
    if (!element) {
      const next = requestAnimationFrame(() => setIsOut(true));
      return () => cancelAnimationFrame(next);
    }
    // What lies under the bar itself can't be seen either.
    const observer = new IntersectionObserver(
      (entries) => setIsOut(!entries.at(-1)?.isIntersecting),
      { rootMargin: "-64px 0px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [id]);
  return isOut;
}
