import { Beams } from "glowyx-ui";
import type { ReactNode } from "react";

/** Sillmoor, the studio on all pages of this kind, is made up. */
export const text = {
  /** The small line on top: when, where or for whom. */
  eyebrow: "Open workshop, every first Friday from four to seven",
  /** A few words that ask people to do one thing. */
  title: "Come and see it while the light is good.",
};

export const action: { label: string; href: string } = {
  label: "Say that you are coming",
  href: "#coming",
};

/**
 * What moves behind the words: one of the library's backgrounds, such as `<Aurora />` or `<Particles />`.
 * They stop while nobody can see them, and by the button. `null` leaves a light that stands still, which is
 * right for a page that has something moving already.
 */
export const light: ReactNode = <Beams />;

export const labels = {
  /** What the button in the corner does, for a screen reader and in its tooltip. */
  stop: "Stop the moving light",
  start: "Let the light move again",
};
