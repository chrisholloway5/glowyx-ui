import { type RefObject, useEffect, useState } from "react";

export interface Reading {
  /** The question whose answer is in view, by id. */
  id: string | null;
  /** Whether so little is left of the question that the running card can take its place. */
  isPast: boolean;
}

/** How far below the upper edge a question counts as the one that is read, in px. */
const LINE = 120;
/** The height of the running card, in rem. */
const RUNNING = 2.75;

/** Which question of a conversation somebody is reading. `count` is how many there are. */
export function useReading(viewport: RefObject<HTMLElement | null>, count: number): Reading {
  const [reading, setReading] = useState<Reading>({ id: null, isPast: false });

  // biome-ignore lint/correctness/useExhaustiveDependencies: it looks for the questions anew when there are others
  useEffect(() => {
    const box = viewport.current;
    if (!box) return;
    let frame = 0;
    const running =
      RUNNING * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const look = () => {
      frame = 0;
      const cards = box.querySelectorAll<HTMLElement>("[data-message-id][data-from=user]");
      const top = box.getBoundingClientRect().top;
      // They stand in their order, so half of them are ruled out at each step.
      let [from, to] = [0, cards.length];
      while (from < to) {
        const middle = (from + to) >> 1;
        if ((cards[middle]?.getBoundingClientRect().top ?? 0) - top <= LINE) from = middle + 1;
        else to = middle;
      }
      // At the end nothing more can come up to the line, so there it is the last one, if that can be seen.
      const last = cards[cards.length - 1];
      const isEnd = box.scrollHeight - box.clientHeight - box.scrollTop < 2;
      const isSeen = isEnd && last && last.getBoundingClientRect().top >= top;
      const card = isSeen ? last : cards[Math.max(0, from - 1)];
      const id = card?.dataset.messageId ?? null;
      const isPast = card ? card.getBoundingClientRect().bottom < top + running : false;
      setReading((last) => (last.id === id && last.isPast === isPast ? last : { id, isPast }));
    };
    const plan = () => {
      frame ||= requestAnimationFrame(look);
    };
    plan();
    box.addEventListener("scroll", plan, { passive: true });
    const sizes = new ResizeObserver(plan);
    sizes.observe(box);
    if (box.firstElementChild) sizes.observe(box.firstElementChild);
    return () => {
      cancelAnimationFrame(frame);
      box.removeEventListener("scroll", plan);
      sizes.disconnect();
    };
  }, [viewport, count]);

  return reading;
}
