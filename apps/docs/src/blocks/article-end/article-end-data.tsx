import { SamplePicture, type Topic } from "glowyx-ui";
import type { ReactNode } from "react";

/** The piece it stands below. Its answers are kept apart from those of others by this. */
export const article = "a-boat-in-the-kitchen";

/** Each leads to everything about it. */
export const topics: readonly Topic[] = [
  { id: "boats", name: "Boats", href: "#boats" },
  { id: "wood", name: "Wood", href: "#wood" },
  { id: "mistakes", name: "Mistakes", href: "#mistakes" },
];

export interface Neighbour {
  title: string;
  href: string;
  /** A small picture with an empty `alt`: the title says what it leads to. */
  picture?: ReactNode;
}
/** The piece before this one, or `null` below the first. */
export const older: Neighbour | null = {
  title: "What the tide brings to a workshop",
  href: "#tide",
  picture: <SamplePicture scene="harbour" label="" />,
};
/** The piece after it, or `null` below the newest. */
export const newer: Neighbour | null = {
  title: "Forty coats of varnish, and why the last one failed",
  href: "#varnish",
  picture: <SamplePicture scene="workshop" label="" />,
};

export const labels = {
  topics: "Topics",
  /** The name of the buttons, for a screen reader, and what each of them does. */
  share: "Share this article",
  shareDevice: "Share",
  copy: "Copy link",
  copied: "Link copied",
  notCopied: "Not copied",
  email: "Send by email",
  question: "Was this useful?",
  yes: "Yes",
  no: "No",
  /** Asked after a No. The No has been counted already, so nobody has to write. */
  missing: "What was missing?",
  /** Says who reads it. */
  reader: "The person who wrote this reads every line.",
  send: "Send",
  thanks: "Thank you. This is a sample, and nothing was sent.",
  failed: "That didn't get through.",
  retry: "Try again",
  /** The name of the two links, for a screen reader. */
  more: "More articles",
  /** Older and newer, and not back and on: these mean different things to different people. */
  older: "Older",
  newer: "Newer",
};
