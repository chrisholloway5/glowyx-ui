import type { ReactNode } from "react";
import { email } from "@/content/office";

export const text = {
  /** The small line on top: when, where or for whom. */
  eyebrow: "Open workshop, on the first Thursday of each month from four",
  /** A few words that ask people to do one thing. */
  title: "Come and walk on a stair of paper.",
};

export const action: { label: string; href: string } = {
  label: "Say that you are coming",
  href: `mailto:${email}?subject=${encodeURIComponent("I am coming to the open workshop")}`,
};

/**
 * What moves behind the words: one of the library's backgrounds, such as `<Aurora />` or `<Particles />`.
 * They stop while nobody can see them, and by the button. `null` leaves a light that stands still, which is
 * right for a page that has something moving already.
 */
export const light: ReactNode = null;

export const labels = {
  /** What the button in the corner does, for a screen reader and in its tooltip. */
  stop: "Stop the moving light",
  start: "Let the light move again",
};
