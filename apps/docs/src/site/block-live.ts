"use client";

import { createContext, type RefObject, useContext, useEffect, useState } from "react";

/** So many frames load beside each other: each is a whole page, and they share one processor. */
const LOADING = 2;
/** So long the page has to rest: whoever scrolls past asks for nothing. */
const REST = 150;

export interface Place {
  /** From the middle of the window, in pixels. */
  distance: number;
  /** Whether its frame is there, and whether it has loaded. */
  live: boolean;
  loaded: boolean;
}

/**
 * Which of the cards near the window are live: the nearest `most`. A frame that is there stays while
 * its card is among them, and new ones begin only as others have loaded.
 */
export function chooseLive<T extends Place>(near: readonly T[], most: number): Set<T> {
  const nearest = [...near].sort((a, b) => a.distance - b.distance).slice(0, most);
  let loading = nearest.filter(({ live, loaded }) => live && !loaded).length;
  return new Set(nearest.filter(({ live }) => live || loading++ < LOADING));
}

/** How many templates run at once in this window. None on a phone, or where data is saved. */
export function mostLive(most = 6): number {
  const { connection } = navigator as { connection?: { saveData?: boolean } };
  if (!matchMedia("(min-width: 48rem)").matches) return 0;
  if (connection?.saveData || matchMedia("(prefers-reduced-data: reduce)").matches) return 0;
  return Math.min(most, matchMedia("(min-width: 80rem)").matches ? 6 : 4);
}

interface Card {
  near: boolean;
  live: boolean;
  loaded: boolean;
  show: (live: boolean) => void;
}

/** Watches the cards of a page and says which of them are live. */
export class LiveCards {
  private readonly most: number | undefined;
  private readonly cards = new Map<Element, Card>();
  private observer: IntersectionObserver | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(most?: number) {
    this.most = most;
  }

  /** Adds a card, and gives the function that takes it out again. */
  add(element: Element, show: (live: boolean) => void): () => void {
    if (this.cards.size === 0) this.start();
    this.cards.set(element, { near: false, live: false, loaded: false, show });
    this.observer?.observe(element);
    return () => {
      this.observer?.unobserve(element);
      this.cards.delete(element);
      if (this.cards.size === 0) this.stop();
      else this.later();
    };
  }

  /** The frame of a card has loaded: the next one may begin. */
  loaded(element: Element): void {
    const card = this.cards.get(element);
    if (!card) return;
    card.loaded = true;
    this.later(0);
  }

  private start() {
    this.observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          const card = this.cards.get(target);
          if (card) card.near = isIntersecting;
        }
        this.later();
      },
      { rootMargin: "25% 0px" },
    );
    addEventListener("scroll", this.onMove, { passive: true });
    addEventListener("resize", this.onMove);
  }

  private stop() {
    this.observer?.disconnect();
    clearTimeout(this.timer);
    removeEventListener("scroll", this.onMove);
    removeEventListener("resize", this.onMove);
  }

  private readonly onMove = () => this.later();

  private later(wait = REST) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.update(), wait);
  }

  private update() {
    const middle = innerHeight / 2;
    const near = [...this.cards].flatMap(([element, card]) => {
      if (!card.near) return [];
      const { top, height } = element.getBoundingClientRect();
      const { live, loaded } = card;
      return [{ card, live, loaded, distance: Math.abs(top + height / 2 - middle) }];
    });
    const chosen = new Set([...chooseLive(near, mostLive(this.most))].map(({ card }) => card));
    for (const card of this.cards.values()) {
      const live = chosen.has(card);
      if (live === card.live) continue;
      card.live = live;
      card.loaded = false;
      card.show(live);
    }
  }
}

/** The cards of the whole page. `LiveFrames` gives a part of a page its own number. */
export const LiveContext = createContext(new LiveCards());

/** Whether this card is live now, and what to call when its frame has loaded. */
export function useLive(card: RefObject<Element | null>): readonly [boolean, () => void] {
  const cards = useContext(LiveContext);
  const [live, setLive] = useState(false);
  useEffect(() => (card.current ? cards.add(card.current, setLive) : undefined), [card, cards]);
  return [live, () => card.current && cards.loaded(card.current)];
}
