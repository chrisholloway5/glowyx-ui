"use client";

import {
  Children,
  Fragment,
  isValidElement,
  type ReactNode,
  type RefObject,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { isCurrentPath } from "../lib/nav-item-classes.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useReducedMotion } from "./use-reduced-motion.js";

/** What a link says about itself. */
export interface LinkPlace {
  href?: string | undefined;
  /** Whether it is the current one. It wins over the address. */
  current?: boolean | undefined;
  match?: "exact" | "prefix" | undefined;
}

/** What the links of one group share. */
export interface CurrentLinks {
  path: string | null | undefined;
  /** Which of those that fit is the current one. `null` until they have said so. */
  winner: string | null;
  /** The address to go by until then, when it could be read from the group's children. */
  guess: string | undefined;
  claim: (link: string, length: number) => () => void;
  /** Tells where the mark of the current link is now, and lets it come from where it was. */
  moveTo: (mark: HTMLElement, still: boolean) => void;
}

const lengthOf = ({ href, current }: LinkPlace) =>
  current ? Number.POSITIVE_INFINITY : (href?.split(/[?#]/, 1)[0]?.length ?? 0);

const fitsPath = ({ href, current, match }: LinkPlace, path: string | null | undefined) =>
  current ?? (href !== undefined && isCurrentPath(href, path, match));

/** The best link among those written straight into the group. A server draws them before any can speak. */
function guessFrom(children: ReactNode, path: string | null | undefined): string | undefined {
  let best: LinkPlace | undefined;
  const look = (nodes: ReactNode) => {
    Children.forEach(nodes, (child) => {
      if (!isValidElement<LinkPlace & { children?: ReactNode }>(child)) return;
      if (child.type === Fragment) return look(child.props.children);
      if (typeof child.props.href !== "string" || !fitsPath(child.props, path)) return;
      if (!best || lengthOf(child.props) > lengthOf(best)) best = child.props;
    });
  };
  look(children);
  return best?.href;
}

const SLIDE = { duration: 200, easing: "cubic-bezier(0.2, 0, 0, 1)" };

/** For the element around some links: finds out which is the current one. Of several, the longest address wins. */
export function useCurrentLinks(
  path: string | null | undefined,
  children: ReactNode,
): CurrentLinks {
  const claims = useRef(new Map<string, number>());
  const [winner, setWinner] = useState<string | null>(null);
  const claim = useCallback((link: string, length: number) => {
    const choose = () => {
      let best: string | null = null;
      for (const [id, each] of claims.current) {
        if (best === null || each > (claims.current.get(best) ?? 0)) best = id;
      }
      setWinner(best);
    };
    claims.current.set(link, length);
    choose();
    return () => {
      claims.current.delete(link);
      choose();
    };
  }, []);

  const last = useRef<HTMLElement | null>(null);
  const moveTo = useCallback((mark: HTMLElement, still: boolean) => {
    const before = last.current;
    last.current = mark;
    // One in a link that has no room, or is gone, is nowhere to come from.
    if (still || !before?.isConnected || before === mark || before.closest("[inert]")) return;
    const [from, to] = [before.getBoundingClientRect(), mark.getBoundingClientRect()];
    // It holds on to the side where the text starts, and grows towards the other.
    const rtl = getComputedStyle(mark).direction === "rtl";
    const way = rtl ? from.right - to.right : from.left - to.left;
    // Both widths in px: from there to "auto" it would jump.
    mark.animate?.(
      [
        { translate: `${way}px`, width: `${from.width}px` },
        { translate: "0px", width: `${to.width}px` },
      ],
      SLIDE,
    );
  }, []);

  const guess = winner === null ? guessFrom(children, path) : undefined;
  return useMemo(
    () => ({ path, winner, guess, claim, moveTo }),
    [path, winner, guess, claim, moveTo],
  );
}

/** For a link: whether it is the current one, and the ref of its mark, which slides over from the last one. */
export function useCurrentLink(
  links: CurrentLinks,
  place: LinkPlace,
): { isCurrent: boolean; mark: RefObject<HTMLSpanElement | null> } {
  const id = useId();
  const mark = useRef<HTMLSpanElement | null>(null);
  const still = useReducedMotion();
  const { path, winner, guess, claim, moveTo } = links;
  const fits = fitsPath(place, path);
  const length = lengthOf(place);
  useIsomorphicLayoutEffect(
    () => (fits ? claim(id, length) : undefined),
    [fits, claim, id, length],
  );
  const isCurrent =
    fits &&
    (winner === null
      ? guess === undefined || guess === place.href
      : place.current || winner === id);
  // Until one has won, several may be marked: none of them is where the mark comes from.
  const hasWon = isCurrent && winner !== null;
  useIsomorphicLayoutEffect(() => {
    if (hasWon && mark.current) moveTo(mark.current, still);
  }, [hasWon, moveTo, still]);
  return { isCurrent, mark };
}
