import { SceneFlow } from "glowyx-ui";
import type { ReactNode } from "react";
import { pages, places } from "@/content/site";

export interface FeaturePoint {
  /** The first words, in bold: what somebody gets who reads no further. */
  start: string;
  text: string;
}

/**
 * No page shows these: that of a feature has parts of its own, in content/feature-pages.tsx. They stand
 * where you put a `FeaturesSplit` without words.
 */
export const text = {
  eyebrow: "Helpers",
  title: "Forty people want to help, and nobody types a list",
  description:
    "Put one form on your page. What comes in is read, answered and sorted, and only the odd one out lands with you.",
  action: { label: "Start a plan", href: places.start },
  secondAction: { label: "Compare the plans", href: pages.pricing.href },
};

/** Three or four. An empty list leaves them out. */
export const points: readonly FeaturePoint[] = [
  {
    start: "Everybody gets an answer",
    text: "while they still think of you, with a date and a thank-you.",
  },
  { start: "Shifts fill by themselves,", text: "around the hours that people can." },
  {
    start: "You see the exceptions:",
    text: "an allergy, a wheelchair, a dog that has to come along.",
  },
];

/**
 * An `img` of 4:3 with its `width` and `height`, or any element. Its `alt` says what the words don't, and is
 * empty if they say it all. This one shows a part of itself on a phone, where the whole would be too small to read.
 */
export const picture: ReactNode = (
  <SceneFlow crop="start" label="" className="@2xl:[--glowyx-sample-scenes-crop:0]" />
);
