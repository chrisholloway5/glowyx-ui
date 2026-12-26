"use client";

import { cn } from "cn";
import { useEdgeInset, useMergedRefs, useScrollState } from "glowyx-ui";
import {
  type ComponentPropsWithoutRef,
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

export interface HeaderFrameProps extends Omit<ComponentPropsWithoutRef<"header">, "children"> {
  /** Always there. */
  first: ReactNode;
  /** Leaves while people scroll down, and is back when they turn round. */
  second: ReactNode;
}

/** `useLayoutEffect`, but not on a server, where React 18 warns about it. */
const useBeforePaint = typeof document === "undefined" ? useEffect : useLayoutEffect;

/**
 * Whether the row has to stay: a panel or a list in it is open, which would be left hanging in the page, or
 * somebody goes through it with the keys or types in it. A press leaves the focus behind too, and doesn't count.
 */
function useInUse(row: RefObject<HTMLElement | null>): boolean {
  const [inUse, setInUse] = useState(false);
  useEffect(() => {
    const element = row.current;
    if (!element) return;
    const look = () =>
      setInUse(element.querySelector("[aria-expanded=true], :focus-visible") !== null);
    // The focus is on its way when it leaves, and there when the next frame comes.
    const later = () => requestAnimationFrame(look);
    const observer = new MutationObserver(look);
    observer.observe(element, { subtree: true, attributeFilter: ["aria-expanded"] });
    element.addEventListener("focusin", look);
    element.addEventListener("focusout", later);
    look();
    return () => {
      observer.disconnect();
      element.removeEventListener("focusin", look);
      element.removeEventListener("focusout", later);
    };
  }, [row]);
  return inUse;
}

/**
 * Two rows at the top of the window. The second one slides behind the first, so the header keeps its
 * height in the page and nothing below it moves.
 */
export function HeaderFrame({ first, second, className, ...props }: HeaderFrameProps) {
  const header = useRef<HTMLElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const { direction, subscribe } = useScrollState();
  /** Whether the header's own place in the page is out of sight. Before that a gap would show. */
  const [past, setPast] = useState(false);
  useEffect(
    () => subscribe(() => setPast(window.scrollY > (header.current?.offsetHeight ?? 0))),
    [subscribe],
  );
  const inUse = useInUse(row);
  const away = past && direction === "forward" && !inUse;

  // What sticks below the header, and what a link jumps to, keep clear of the rows that are there.
  const whole = useEdgeInset("top", { active: !away });
  const part = useEdgeInset("top", { active: away });
  useBeforePaint(() => {
    if (!away || !row.current) return;
    // A jump back up brings the second row, so its place stays free above whatever is jumped to.
    const { style } = document.documentElement;
    const before = style.scrollPaddingTop;
    style.scrollPaddingTop = `calc(${before || "0px"} + ${row.current.offsetHeight}px)`;
    const kept = style.scrollPaddingTop;
    return () => {
      if (style.scrollPaddingTop === kept) style.scrollPaddingTop = before;
    };
  }, [away]);

  return (
    <header
      {...props}
      ref={useMergedRefs<HTMLElement>(header, whole)}
      data-away={away ? "" : undefined}
      className={cn(
        // It lets presses through where the second row has gone.
        "group/header pointer-events-none sticky top-(--glowyx-inset-before,0px) z-40 text-foreground print:hidden",
        // Without scripts the departments take several rows, which would cover a phone.
        "noscript:relative",
        className,
      )}
    >
      <div
        ref={part}
        className="pointer-events-auto relative z-1 border-border border-b bg-background"
      >
        {first}
      </div>
      <div
        ref={row}
        className="pointer-events-auto border-border border-b bg-background transition-[translate] duration-200 ease-out group-data-away/header:-translate-y-full motion-reduce:transition-none"
      >
        {second}
      </div>
    </header>
  );
}
