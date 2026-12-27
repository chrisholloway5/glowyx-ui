import { SampleLogo } from "glowyx-ui";
import type { ReactNode } from "react";

export interface FocusStep {
  /** One or two words: "Your dates". */
  label: string;
  /** Where a step that is done can be changed. Without one it isn't a link. */
  href?: string;
}

export const labels = {
  /** What a screen reader hears after the name in the logo. */
  home: "Home",
  /** The name of the list of steps, for a screen reader. */
  progress: "Progress",
  /** After the name of a step, for a screen reader. */
  done: "done",
  /** Stands in the place of the list where that has no room. */
  position: (at: number, count: number) => `Step ${at} of ${count}`,
  /** After the last step. */
  finished: "All done",
};

/** An `img` with the company's name as its `alt` does as well. */
export const brand: ReactNode = <SampleLogo name="Harthollow" mark={5} size="sm" />;

/** Two to five steps, or an empty list. */
export const steps: readonly FocusStep[] = [
  { label: "Dates", href: "#dates" },
  { label: "Guests", href: "#guests" },
  { label: "Extras", href: "#extras" },
  { label: "Pay" },
];

/** Somebody to ask, or `null`. `label` is read out, and `detail` is what people see where there is room. */
export const help: { label: string; detail: string; href: string } | null = {
  label: "Help by telephone",
  detail: "+1 212 555 0142",
  href: "tel:+12125550142",
};

/** The way out, or `null`. Say in it what becomes of the answers. */
export const leave: { label: string; href: string } | null = {
  label: "Save and leave",
  href: "#bookings",
};
