import { SampleLogo, SamplePicture } from "glowyx-ui";
import type { ReactNode } from "react";

export interface Story {
  /** The page that tells all of it. */
  href: string;
  /** What was done: a verb, a number, and the means. "Planned 40 launches with one list." */
  title: string;
  /** Their name, or their logo: an `img` with the name as its `alt`. */
  customer: ReactNode;
  /** Trade and size, so that readers find somebody like themselves. */
  about: string;
  /** One result, as the customer has measured it. Without one the card closes up. */
  result?: { value: string; label: string };
  /** An `img` with an empty `alt`: the title says it already. */
  picture?: ReactNode;
  /** Writes the word Sample on the card. Delete the line when the story is a real one. */
  sample?: boolean;
}

export const text = {
  title: "Three customers, a year later",
  description: "What we changed, what came of it, and what we would do differently today.",
};

export const labels = {
  /** Before a customer's name, for a screen reader. */
  customer: "Customer",
  sample: "Sample",
  /** The name of the links that choose a trade, for a screen reader. */
  filters: "Show stories about",
};

/** The way to all stories, or `null`. */
export const more: { label: string; href: string } | null = {
  label: "All stories",
  href: "#stories",
};

/** One to nine. The first of each three is large. Only customers who agreed, and figures that they can show. */
export const stories: readonly Story[] = [
  {
    href: "#ardenquay",
    title: "Answered every question about a price within three days, from one page",
    customer: <SampleLogo name="Ardenquay" mark={7} typeface="wide" size="sm" />,
    about: "Boatyard, 14 people",
    result: { value: "3 days", label: "from a question to a price. It took eleven before." },
    picture: <SamplePicture scene="workshop" label="" />,
    sample: true,
  },
  {
    href: "#kelpworth",
    title: "Stopped baking for the bin by counting once at noon",
    customer: <SampleLogo name="Kelpworth" mark={3} typeface="wide" size="sm" />,
    about: "Nine bakeries",
    result: { value: "38 % less", label: "bread left when the doors close" },
    picture: <SamplePicture scene="table" label="" />,
    sample: true,
  },
  {
    href: "#tarnwicket",
    title: "Moved 6,000 readers to renewals by text message",
    customer: <SampleLogo name="Tarnwicket" mark={14} typeface="serif" size="sm" />,
    about: "Town library, 3 branches",
    result: { value: "1 in 4", label: "calls to the desk that nobody has to make now" },
    picture: <SamplePicture scene="room" label="" />,
    sample: true,
  },
];
