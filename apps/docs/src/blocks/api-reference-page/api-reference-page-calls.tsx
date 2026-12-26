"use client";

import { cn } from "cn";
import {
  Drawer,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
  NavList,
  NavListGroup,
  NavListItem,
  NavListLink,
  useEdgeInset,
  useScrollSpy,
} from "glowyx-ui";
import { MenuIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ApiMethodSign } from "./api-reference-page-method";

export interface ApiCallsGroup {
  title: string;
  /** Whether it is on this page. */
  isHere: boolean;
  entries: readonly {
    id: string;
    title: string;
    href: string;
    method?: string;
    isGone?: boolean;
  }[];
}

export interface ApiCallsProps {
  groups: readonly ApiCallsGroup[];
  /** What the bar on a phone says above the first call. */
  title: string;
  /** Where the link that skips the list leads. */
  skipTo: string;
  labels: { calls: string; skipCalls: string; close: string; isGone: string };
}

/** Up to here all calls are in sight, and more than these fold up by resource. */
const MOST_OPEN = 40;

function List({
  groups,
  active,
  label,
  gone,
  onChoose,
}: Pick<ApiCallsProps, "groups"> & {
  active: string | null;
  label: string;
  gone: string;
  onChoose?: () => void;
}) {
  const folds = groups.reduce((sum, { entries }) => sum + entries.length, 0) > MOST_OPEN;
  const holding = groups.find(({ entries }) => entries.some(({ id }) => id === active))?.title;
  const [open, setOpen] = useState<readonly string[]>(() =>
    groups.filter(({ isHere }) => isHere).map(({ title }) => title),
  );
  const [last, setLast] = useState(holding);
  if (holding !== last) {
    setLast(holding);
    if (holding && !open.includes(holding)) setOpen([...open, holding]);
  }
  return (
    <NavList
      label={label}
      size="sm"
      variant="line"
      openGroups={open}
      onOpenGroupsChange={setOpen}
      // What is folded can't be unfolded without scripts.
      className="noscript:[&_[hidden]]:[content-visibility:visible]! noscript:[&_[hidden]]:block! noscript:[&_[hidden]]:h-auto!"
    >
      {groups.map(({ title, entries }) => (
        <NavListGroup key={title} label={title} collapsible={folds} value={title}>
          {entries.map(({ id, title: name, href, method, isGone }) => (
            <NavListItem key={id}>
              <NavListLink
                href={href}
                current={id === active}
                aria-current={id === active ? "location" : undefined}
                {...(onChoose && { onClick: onChoose })}
              >
                {/* The method stands last, so the names are in line and are read first. */}
                <span
                  className={cn(
                    "min-w-0 grow wrap-anywhere",
                    isGone && "line-through decoration-muted-foreground",
                  )}
                >
                  {name}
                </span>
                {isGone ? (
                  <span className="shrink-0 text-xs/5">{gone}</span>
                ) : (
                  method && <ApiMethodSign method={method} size="sm" />
                )}
              </NavListLink>
            </NavListItem>
          ))}
        </NavListGroup>
      ))}
    </NavList>
  );
}

/** The list of all calls: beside them, and on a phone behind a bar that says which one is in sight. */
export function ApiCalls({ groups, title, skipTo, labels }: ApiCallsProps) {
  const here = groups.filter(({ isHere }) => isHere).flatMap(({ entries }) => entries);
  const { active } = useScrollSpy({ ids: here.map(({ id }) => id) });
  const box = useRef<HTMLDivElement>(null);
  const inset = useEdgeInset("top", { order: 99 });
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [isShown, setIsShown] = useState(false);
  const [side, setSide] = useState<"left" | "right">("left");
  const name = here.find(({ id }) => id === active)?.title ?? title;

  // The list goes along with the page. Only its own box scrolls.
  useEffect(() => {
    const link = active && box.current?.querySelector<HTMLElement>("[aria-current=location]");
    if (!box.current || !link) return;
    const top = link.getBoundingClientRect().top - box.current.getBoundingClientRect().top;
    if (top < 0 || top + link.offsetHeight > box.current.clientHeight)
      box.current.scrollTop += top - box.current.clientHeight / 3;
  }, [active]);

  return (
    <>
      <div
        ref={box}
        className="min-w-0 overflow-y-auto overscroll-contain max-lg:hidden max-lg:noscript:mt-4 max-lg:noscript:block max-lg:noscript:max-h-56 max-lg:noscript:rounded-lg max-lg:noscript:border max-lg:noscript:border-border max-lg:noscript:p-3 lg:sticky lg:top-(--api-top) lg:max-h-[calc(100dvh-var(--api-top))] lg:self-start lg:py-8 lg:pe-2 print:hidden!"
      >
        <a
          href={skipTo}
          className="sr-only focus-visible:not-sr-only focus-visible:mb-3 focus-visible:block focus-visible:rounded-md focus-visible:px-2 focus-visible:py-1.5 focus-visible:text-sm focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring"
        >
          {labels.skipCalls}
        </a>
        <List groups={groups} active={active} label={labels.calls} gone={labels.isGone} />
      </div>
      <div
        ref={inset}
        // The page keeps clear of what is under the bar, and would jump for its own button without this.
        className="*:scroll-mt-[calc(-1rem-var(--glowyx-inset-top,0px))] sticky top-[var(--glowyx-inset-before,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px)))] z-20 -mx-(--glowyx-container-side) h-11 border-border border-b bg-background lg:hidden noscript:hidden print:hidden"
      >
        <Drawer
          open={isShown}
          onOpenChange={(next) => {
            if (trigger.current)
              setSide(getComputedStyle(trigger.current).direction === "rtl" ? "right" : "left");
            setIsShown(next);
          }}
          side={side}
        >
          <DrawerTrigger
            ref={trigger}
            aria-label={`${labels.calls}: ${name}`}
            className="flex h-11 w-full cursor-(--glowyx-cursor-action,pointer) items-center gap-2 px-(--glowyx-container-side) text-start font-medium text-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset"
          >
            <MenuIcon aria-hidden="true" className="size-4 shrink-0" />
            <span className="min-w-0 truncate">{name}</span>
          </DrawerTrigger>
          <DrawerContent
            size="sm"
            closeLabel={labels.close}
            initialFocus={() =>
              list.current?.querySelector<HTMLElement>("[aria-current=location]") ?? true
            }
          >
            <DrawerTitle>{labels.calls}</DrawerTitle>
            <div ref={list}>
              <List
                groups={groups}
                active={active}
                label={labels.calls}
                gone={labels.isGone}
                // After the browser has set off.
                onChoose={() => setTimeout(() => setIsShown(false))}
              />
            </div>
          </DrawerContent>
        </Drawer>
      </div>
    </>
  );
}
