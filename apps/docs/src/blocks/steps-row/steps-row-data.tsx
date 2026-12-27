import type { ReactNode } from "react";

export interface Step {
  /** What happens, as a short sentence: "We come to you". */
  title: string;
  text?: ReactNode;
  /** How long it takes, or when it is: "Within 48 hours". It stands on the line, beside the number. */
  time?: string;
  /** An `img` with an empty `alt`, or a drawing: the words say it already. */
  picture?: ReactNode;
}

export const text = {
  title: "Your bike runs again, and you never push it anywhere",
};

export const labels = {
  /** Stands beside the time of the step in `current`. */
  here: "You are here",
};

/** Three to five. The numbers come from the order, so a step can go anywhere. */
export const steps: readonly Step[] = [
  {
    time: "2 minutes",
    title: "Tell us what it does",
    text: "“It squeaks” is enough, and a picture helps. You see the price before you book.",
  },
  {
    time: "Within 48 hours",
    title: "We come to where it stands",
    text: "Your yard, your office, or the rack at the station. Nobody has to hold the wheel.",
  },
  {
    time: "About 40 minutes",
    title: "You ride a round while we wait",
    text: "If something still isn't right, we mend it there and then. The work holds for a year.",
  },
];

/** The button under the last step, or `null`: there people know enough to press it. */
export const action: { label: string; href: string } | null = {
  label: "Book a visit",
  href: "#book",
};
