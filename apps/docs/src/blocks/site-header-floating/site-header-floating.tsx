"use client";

import { cn } from "cn";
import {
  Button,
  buttonVariants,
  isCurrentPath,
  MenuCloseIcon,
  Navbar,
  NavbarActions,
  NavbarBrand,
  NavbarContent,
  NavbarLink,
  type NavbarProps,
  useClickOutside,
} from "glowyx-ui";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import {
  type HeaderLink,
  action as ourAction,
  labels as ourLabels,
  links as ourLinks,
  mark as ourMark,
  text,
} from "./site-header-floating-data";

export interface SiteHeaderFloatingProps
  extends Omit<NavbarProps, "children" | "variant" | "height" | "width"> {
  name?: ReactNode;
  mark?: ReactNode;
  /** Where the logo leads. */
  home?: string;
  links?: readonly HeaderLink[];
  action?: HeaderLink | null;
  /** Lies on the first section instead of standing above it: for a hero with a picture or a ground of its own. */
  over?: boolean;
  labels?: Partial<typeof ourLabels>;
}

/** Narrow from 80 px on, and wide again above 40. With one line for both the bar would tremble at it. */
function useIsNarrow(): boolean {
  const [isNarrow, setNarrow] = useState(false);
  useEffect(() => {
    const look = () => setNarrow((was) => window.scrollY > (was ? 40 : 80));
    look();
    window.addEventListener("scroll", look, { passive: true });
    return () => window.removeEventListener("scroll", look);
  }, []);
  return isNarrow;
}

/**
 * The bar itself keeps the height of one row, so that nothing in the page moves when the menu opens. What
 * people see is the row in it, which grows downwards over the page.
 */
const barClasses = cn(
  "group/bar h-(--glowyx-navbar-height) w-[calc(100%-2rem)] max-w-[60rem] rounded-none border-0 bg-transparent shadow-none backdrop-blur-none data-narrow:max-w-[40rem] md:min-w-fit [@media(prefers-reduced-transparency:reduce)]:bg-transparent",
  "transition-[max-width,translate] duration-200 ease-out motion-reduce:transition-none",
  // Below 13rem, as with large text on a phone, the button moves into the menu.
  "max-md:[container:bar/inline-size]",
);
const rowClasses = cn(
  "*:data-[slot=navbar-row]:grid *:data-[slot=navbar-row]:grid-rows-[calc(var(--glowyx-navbar-height)-2px)_auto] *:data-[slot=navbar-row]:max-w-none *:data-[slot=navbar-row]:grid-cols-[minmax(min-content,1fr)_minmax(0,auto)] *:data-[slot=navbar-row]:gap-x-2 md:*:data-[slot=navbar-row]:gap-x-4 *:data-[slot=navbar-row]:py-0 *:data-[slot=navbar-row]:ps-5 *:data-[slot=navbar-row]:pe-2.5 md:*:data-[slot=navbar-row]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]",
  "*:data-[slot=navbar-row]:rounded-[min(2rem,calc(var(--radius)*3.5))] *:data-[slot=navbar-row]:border *:data-[slot=navbar-row]:border-border *:data-[slot=navbar-row]:bg-popover/85 *:data-[slot=navbar-row]:shadow-[shadow:var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2))] *:data-[slot=navbar-row]:backdrop-blur-md",
  // Text that shines through is the usual complaint: none does where the glass isn't there, or isn't wanted.
  "not-supports-[backdrop-filter:blur(1px)]:*:data-[slot=navbar-row]:bg-popover [@media(prefers-reduced-transparency:reduce)]:*:data-[slot=navbar-row]:bg-popover data-open:*:data-[slot=navbar-row]:bg-popover",
);

/** The bar of a website as a pill above the page, which draws together as people scroll. On a phone it unrolls. */
export function SiteHeaderFloating({
  name = text.name,
  mark = ourMark,
  home = "/",
  links = ourLinks,
  action = ourAction,
  over = false,
  labels: ownLabels,
  path,
  className,
  onKeyDown,
  ...props
}: SiteHeaderFloatingProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const menuId = useId();
  const isNarrow = useIsNarrow();
  const [isOpen, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const inside = useClickOutside([button, menu], () => setOpen(false), {
    enabled: isOpen,
    focus: true,
  });
  // Of several that fit, the longest address wins, as in the bar.
  const hasMenu = links.length > 0;
  const current = links
    .filter(({ href }) => isCurrentPath(href, path))
    .sort((a, b) => b.href.length - a.href.length)[0];

  return (
    <Navbar
      variant="floating"
      height="lg"
      path={path}
      data-narrow={isNarrow ? "" : undefined}
      data-open={isOpen ? "" : undefined}
      {...props}
      className={cn(
        barClasses,
        rowClasses,
        // Out of the flow, with its gap as the margin.
        over && "fixed inset-x-0 top-(--glowyx-inset-before,0px)",
        className,
      )}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== "Escape" || !isOpen) return;
        setOpen(false);
        button.current?.focus();
      }}
    >
      <NavbarBrand href={home} homeLabel={labels.home}>
        {mark && <span className="flex shrink-0 items-center">{mark}</span>}
        <span
          className={cn(
            "grid min-w-0 grid-cols-[minmax(0,1fr)] transition-[grid-template-columns,opacity] duration-200 ease-out motion-reduce:transition-none",
            mark &&
              "group-data-narrow/bar:grid-cols-[minmax(0,0fr)] group-data-narrow/bar:opacity-0",
          )}
        >
          <span className="truncate">{name}</span>
        </span>
      </NavbarBrand>
      {hasMenu && (
        <NavbarContent align="center" showFrom="md" label={labels.main}>
          {links.map(({ label, href }) => (
            // Many stand closer together on a tablet, where a wide font would push the action out.
            <NavbarLink key={label} href={href} className={cn(links.length > 5 && "max-lg:px-2")}>
              {label}
            </NavbarLink>
          ))}
        </NavbarContent>
      )}
      <NavbarActions className="ms-0 min-w-0 gap-1 md:col-start-3">
        {action && (
          <a
            href={action.href}
            className={cn(buttonVariants(), "min-w-0 shrink", hasMenu && "@max-[13rem]/bar:hidden")}
          >
            <span className="truncate">{action.label}</span>
          </a>
        )}
        {hasMenu && (
          <Button
            ref={button}
            variant="ghost"
            size="icon-lg"
            aria-label={labels.menu}
            aria-expanded={isOpen}
            aria-controls={menuId}
            className="shrink-0 md:hidden noscript:hidden"
            onClick={() => setOpen(!isOpen)}
          >
            <MenuCloseIcon lines={2} on={isOpen} className="size-6" />
          </Button>
        )}
      </NavbarActions>
      {hasMenu && (
        <div
          ref={menu}
          id={menuId}
          {...inside}
          // Without scripts it is open, as nothing else would open it.
          className={cn(
            "col-span-full grid transition-[grid-template-rows,visibility] duration-200 ease-out motion-reduce:transition-none md:hidden noscript:visible noscript:grid-rows-[1fr]",
            isOpen ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]",
          )}
        >
          <nav aria-label={labels.menu} className="min-h-0 overflow-hidden">
            <ul className="m-0 max-h-[calc(100dvh-7rem)] list-none overflow-y-auto border-border border-t p-0 py-2 pe-2.5">
              {links.map(({ label, href }) => (
                <li key={label}>
                  <a
                    href={href}
                    aria-current={current?.href === href ? "page" : undefined}
                    className="flex min-h-12 items-center rounded-md py-2 font-medium text-lg text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:-outline-offset-3 motion-reduce:transition-none aria-[current=page]:text-foreground"
                    onClick={() => setOpen(false)}
                  >
                    {label}
                  </a>
                </li>
              ))}
              {action && (
                <li className="hidden pt-2 pb-1 @max-[13rem]/bar:block">
                  <a
                    href={action.href}
                    className={cn(buttonVariants(), "h-auto min-h-10 w-full whitespace-normal")}
                    onClick={() => setOpen(false)}
                  >
                    {action.label}
                  </a>
                </li>
              )}
            </ul>
          </nav>
        </div>
      )}
    </Navbar>
  );
}
