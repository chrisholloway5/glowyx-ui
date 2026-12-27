import type { ChatStatus } from "glowyx-ui";

/** One of the files that questions are about. */
export interface DocFile {
  id: string;
  name: string;
  /** In bytes. */
  size?: number;
  mediaType?: string;
  /** Only one that is `ready` can be asked. */
  status: "ready" | "reading" | "failed";
  /** How far the reading is, in percent. */
  progress?: number | undefined;
  /** Why it can't be read, and what helps. */
  error?: string;
  /** The text of each page. An empty line begins a new paragraph. */
  pages?: readonly string[];
  /** When it was last changed, as a time stamp. An answer from before says that it was. */
  changedAt?: number;
}

/** The place in a file that an answer stands on. The text points to it with `[^1]`. */
export interface Passage {
  /** From 1. */
  index: number;
  /** The id of the file. */
  file: string;
  /** What it was called, which is still said once it is taken out. */
  name: string;
  /** From 1. */
  page?: number;
  /** The words as the model gave them. The page shows whether they stand there. */
  quote?: string;
}

export interface Turn {
  id: string;
  from: "user" | "assistant";
  /** Markdown in an answer. */
  text: string;
  status: "pending" | "running" | "done" | "stopped" | "error";
  /** A time stamp in milliseconds. */
  createdAt: number;
  passages?: readonly Passage[] | undefined;
  /** In how many files this answer was looked for. */
  files?: number;
  /** What the server said, when it failed. */
  details?: string;
}

/** All that the page has to know and to do. Your files and your assistant go in as one of these. */
export interface Desk {
  files: readonly DocFile[];
  /** Uploads and reads files. Leave it out where nobody may add any: then a dropped one is refused in words. */
  addFiles?: (files: readonly File[]) => void;
  removeFile?: (id: string) => void;
  /** Brings one back that was taken out. */
  restoreFile?: (id: string) => void;
  /** Reads one again that has failed. */
  retryFile?: (id: string) => void;

  turns: readonly Turn[];
  status: ChatStatus;
  /** Asks in the files with these ids. Give `false`, or a promise of it, for what couldn't be sent. */
  ask: (question: string, files: readonly string[]) => unknown;
  stop: () => void;
  /** Answers a question once more, by the id of the answer, in the files that are ticked by now. */
  retry: (answer: string, files: readonly string[]) => unknown;
}
