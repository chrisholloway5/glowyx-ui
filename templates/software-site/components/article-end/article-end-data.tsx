import type { Topic } from "glowyx-ui";
import type { ReactNode } from "react";

/** The page of each story passes what stands here: what is older, and what is newer. */
export const article = "news";
export const topics: readonly Topic[] = [];

export interface Neighbour {
  title: string;
  href: string;
  /** A small picture with an empty `alt`: the title says what it leads to. */
  picture?: ReactNode;
}
export const older: Neighbour | null = null;
export const newer: Neighbour | null = null;

export const labels = {
  topics: "Topics",
  /** The name of the buttons, for a screen reader, and what each of them does. */
  share: "Pass this on",
  shareDevice: "Share",
  copy: "Copy link",
  copied: "Link copied",
  notCopied: "Not copied",
  email: "Send by email",
  /** The question and its answers show with `question`. Its form sends nothing until you give it a server. */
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
  more: "More news",
  /** Older and newer, and not back and on: these mean different things to different people. */
  older: "Older",
  newer: "Newer",
};
