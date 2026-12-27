import { eventsAYear, freeEvents } from "@/content/prices";
import { places } from "@/content/site";

export interface CallLink {
  label: string;
  href: string;
}

/**
 * The title says what happens next, not "Ready to get started?". Three patterns that work:
 * a result and its time ("Plan your next evening before lunch."), the first step ("Bring last year's list."),
 * or the end of a nuisance ("Never copy a rota by hand again.").
 */
export const text: {
  title: string;
  description: string;
  action: CallLink;
  secondAction: CallLink;
  /** Takes a worry away: the price, the card, the way out. */
  note: string;
} = {
  title: "Plan your next evening before lunch.",
  description: "Bring last year's list. You only change what is different this time.",
  action: { label: "Start a plan", href: places.start },
  secondAction: { label: "See how it works", href: places.how },
  note: `Free for ${eventsAYear(freeEvents)}. No card.`,
};
