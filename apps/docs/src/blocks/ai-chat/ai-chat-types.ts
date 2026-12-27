import type { ChatStatus, RunStatus } from "glowyx-ui";

/** A stretch of an answer or a question. They stand in their order. */
export type Part = TextPart | ReasoningPart | ToolPart | Source | FilePart | NoticePart;

export interface TextPart {
  type: "text";
  /** Markdown in an answer, plain words in a question. */
  text: string;
}
/** What it went through on the way to the answer, if your model tells. */
export interface ReasoningPart {
  type: "reasoning";
  text: string;
  status: RunStatus;
}
/** Something that was looked up or worked out. */
export interface ToolPart {
  type: "tool";
  name: string;
  status: RunStatus;
  /** What was done, in words for people. */
  title: string;
  /** What came of it, in two or three. */
  summary?: string;
  input?: unknown;
  output?: unknown;
  /** Why it failed. */
  error?: string;
}
/** What an answer stands on. The text points to it with `[^1]`. */
export interface Source {
  type: "source";
  /** From 1. */
  index: number;
  title: string;
  /** Empty for one that isn't there any more. */
  href: string;
  /** Where it is from, if not the address says it best. */
  host?: string;
  date?: string;
  /** The words that were used. */
  quote?: string;
}
export interface FilePart {
  type: "file";
  name: string;
  /** In bytes. */
  size?: number;
  mediaType?: string;
}
/** Why an answer isn't whole. `until` is a time stamp: from then on it can be tried again. */
export interface NoticePart {
  type: "notice";
  kind: "error" | "limit" | "declined" | "cut-off" | "info";
  title?: string;
  text?: string;
  /** What the server said, word for word. */
  details?: string;
  until?: number;
}

export interface Turn {
  id: string;
  /** `system` is this page itself. */
  from: "user" | "assistant" | "system";
  parts: readonly Part[];
  /** `pending` until the first word comes, `running` until the last. */
  status: RunStatus;
  /** A time stamp in milliseconds. */
  createdAt: number;
  /** Which of its versions this is, from 0, and how many there are. */
  version?: { index: number; count: number };
}

/** A line in the list. */
export interface Summary {
  id: string;
  title: string;
  /** A time stamp in milliseconds. */
  updatedAt: number;
  /** `running` while an answer is written in it, also in one that isn't open. */
  status: RunStatus;
}

/** All that the page has to know and to do. Your assistant goes in as one of these. */
export interface Chat {
  /** The open conversation as it is read, without versions that aren't looked at. */
  messages: readonly Turn[];
  status: ChatStatus;
  /** Give `false`, or a promise of it, for what couldn't be sent: the words come back into the box. */
  send: (text: string, files: readonly File[]) => unknown;
  /** Ends the answer that is being written. What is there stays. */
  stop: () => void;
  /** Goes on with the last answer, where it was stopped. */
  resume: () => void;
  /** Answers once more. The answer before stays as a version. */
  retry: (answer: string) => void;
  /** Asks a question in other words. The one before stays as a version, with all that followed it. */
  edit: (question: string, text: string) => void;
  /** Shows another version of a turn, with what followed that one. */
  showVersion: (turn: string, index: number) => void;

  /** The newest first. */
  chats: readonly Summary[];
  /** The one that is open, `null` for a new one without a question. */
  chatId: string | null;
  openChat: (id: string) => void;
  newChat: () => void;
  renameChat: (id: string, title: string) => unknown;
  deleteChat: (id: string) => void;
  /** Brings a deleted one back. */
  restoreChat: (id: string) => void;
}
