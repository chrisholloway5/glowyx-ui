import type { WayId } from "../content/ways";

/** A part of a file that an answer can point to. */
export interface Passage {
  /** Its place in the file, as it stands in the address. */
  at: string;
  heading: string;
  /** Markdown. */
  text: string;
}

/** A file that the assistant can read. */
export interface Paper {
  id: string;
  name: string;
  about: string;
  passages: readonly Passage[];
}

/** One that somebody has added. It stays in their browser, and goes along with the questions it is attached to. */
export interface OwnFile {
  id: string;
  name: string;
  text: string;
  /** In bytes. */
  size: number;
  added: number;
}

/** What an answer stands on. Its number is what `[^1]` in the text means. */
export interface Source {
  index: number;
  title: string;
  /** Where in it: the heading, the page. */
  place?: string;
  quote?: string;
  /** A passage in one of the files here. */
  file?: { id: string; at: string };
  /** Or an address on the web. */
  href?: string;
}

/** What the assistant wants to do and may only do with leave. */
export interface Request {
  id: string;
  tool: "save-file";
  name: string;
  text: string;
}

/** Why an answer isn't whole. */
export type Trouble =
  /** The connection broke while it came. */
  | "lost"
  /** There was no connection when it was asked for. */
  | "offline"
  /** The server gave an error. */
  | "failed"
  /** Too many questions in too short a time. */
  | "limit"
  /** The assistant won't answer this. */
  | "refused"
  /** It reached the greatest length. */
  | "length"
  /** The page was closed while it came. */
  | "closed";

/**
 * What comes from the server, one after the other. Anything that an assistant can say has to become one of these,
 * and lib/assistant.ts is the place for that.
 */
export type Piece =
  /** The next words of the answer, as Markdown. `[^1]` points to the source with that number. */
  | { kind: "text"; text: string }
  /** What it thinks before it answers. */
  | { kind: "thought"; text: string }
  /** Something it does on the way. One with an id that was there already takes its place. */
  | { kind: "step"; id: string; title: string; state: "running" | "done" | "error"; says?: string }
  | { kind: "source"; source: Source }
  /** What the conversation could be called. The first one counts. */
  | { kind: "title"; text: string }
  /** It waits for leave, and the answer goes on once that is given or refused. */
  | { kind: "request"; request: Request }
  /** How many words it has read and written. */
  | { kind: "used"; read: number; written: number }
  /** The last one of an answer that is over. Where it is missing, the connection broke. */
  | { kind: "end"; why: "done" | "request" | "refused" | "length" }
  /** The last one of an answer that failed. `wait` says in how many seconds it can be tried again. */
  | { kind: "error"; why: "failed" | "limit"; wait?: number; says?: string };

/** What goes to the server with a question. */
export interface Asked {
  /** The conversation so far, the question last. */
  messages: { from: "you" | "assistant"; text: string }[];
  /** The files that belong to it. */
  files: { id: string; name: string; text: string }[];
  /** How it should answer, in the words of whoever asks. */
  manner: string;
  way: WayId;
  /** How many answers this question has had already. */
  before: number;
  /** What is there of an answer that is to go on. */
  soFar?: string;
  /** Whether it may do what it asked leave for. */
  leave?: { id: string; given: boolean };
  /** What the stand-in should do wrong, to see how that looks. An assistant of yours has no use for it. */
  pretend?: string;
}

export interface Question {
  id: string;
  from: "you";
  /** The answer that it follows, or `null` for a first one. */
  after: string | null;
  at: number;
  text: string;
  files: { id: string; name: string; size: number }[];
}

export interface Step {
  id: string;
  title: string;
  state: "running" | "done" | "error";
  says?: string;
}

export interface Answer {
  id: string;
  from: "assistant";
  /** The question that it answers. */
  after: string;
  at: number;
  text: string;
  /** `"waiting"` is one that goes out once there is a connection. */
  state: "waiting" | "running" | "done" | "stopped" | "failed" | "request";
  way: WayId;
  thought?: string;
  /** When it began and ended to think. */
  thinking?: { from: number; to?: number };
  steps?: Step[];
  sources?: Source[];
  /** `file` is the id of what was saved. */
  request?: Request & { given?: boolean; file?: string };
  trouble?: Trouble;
  /** What the server said about it. */
  says?: string;
  /** When it can be tried again. */
  until?: number;
  used?: { read: number; written: number };
}

export type Entry = Question | Answer;

/** What the list of conversations knows of one. */
export interface Head {
  id: string;
  title: string;
  /** Whether somebody has given it its title, so that no other takes its place. */
  named?: boolean;
  changed: number;
  pinned?: boolean;
  /** One that came with the app. */
  sample?: boolean;
  /** How many questions it has. */
  questions: number;
}

/**
 * A conversation. It is a tree: a question that was changed stands beside the one before, each with all that
 * followed it. So does an answer that was asked for again.
 */
export interface Chat extends Head {
  entries: readonly Entry[];
  /** Which one is looked at where there are several, by what they follow. Default: the last one. */
  shown: Readonly<Record<string, string>>;
}

/** A question with the answer that is looked at. What the page draws is a row of these. */
export interface Turn {
  question: Question;
  /** All ways in which it was put, by id, and all its answers. */
  questions: readonly string[];
  answer: Answer | undefined;
  answers: readonly string[];
}
