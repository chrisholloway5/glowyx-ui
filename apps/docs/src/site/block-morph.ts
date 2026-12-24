"use client";

import { flushSync } from "react-dom";

/** The cards that are in the window now. */
const inWindow = (list: Element) =>
  [...list.querySelectorAll<HTMLElement>("[data-card]")].filter((card) => {
    const { top, bottom } = card.getBoundingClientRect();
    return bottom > 0 && top < innerHeight;
  });

/**
 * Changes the shape of every card at once. The card at the top of the window keeps its place, though
 * all others have more or less room now. Unless `still`, each card grows or shrinks into its new
 * shape, where the browser knows how.
 */
export function changeShape(list: Element, apply: () => void, still: boolean): void {
  const before = inWindow(list);
  const first = before.find((card) => card.getBoundingClientRect().top >= 0);
  const place = first?.getBoundingClientRect().top ?? 0;
  const change = () => {
    flushSync(apply);
    // Only for somebody in the middle of the list: at its start nothing has moved.
    if (first && list.getBoundingClientRect().top < 0)
      scrollBy({ top: first.getBoundingClientRect().top - place, behavior: "instant" });
  };
  if (still || !document.startViewTransition) {
    change();
    return;
  }
  const named = new Set<HTMLElement>();
  const name = (cards: readonly HTMLElement[]) => {
    for (const card of cards) {
      card.style.viewTransitionName = `template-${card.dataset.card}`;
      named.add(card);
    }
  };
  const root = document.documentElement;
  // The stylesheet knows this change by it (app/styles/templates.css).
  root.dataset.cards = "changing";
  name(before);
  const { finished } = document.startViewTransition(() => {
    change();
    name(inWindow(list));
  });
  const done = () => {
    delete root.dataset.cards;
    for (const card of named) card.style.viewTransitionName = "";
  };
  finished.then(done, done);
}
