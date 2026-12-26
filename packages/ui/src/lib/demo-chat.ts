import type { ChatStatus, RunStatus } from "./run-status.js";
import { seeded, seedOf } from "./seeded-random.js";

/** When it began and ended, as time stamps in milliseconds. */
interface Timed {
  startedAt?: number | undefined;
  endedAt?: number | undefined;
}

export interface ChatTextPart {
  type: "text";
  /** Markdown, if your answers have it. */
  text: string;
}
/** What a Reasoning shows. */
export interface ChatReasoningPart extends Timed {
  type: "reasoning";
  text: string;
  status: RunStatus;
}
/** What a ToolCall shows. */
export interface ChatToolPart extends Timed {
  type: "tool";
  name: string;
  status: RunStatus;
  title?: string | undefined;
  summary?: string | undefined;
  input?: unknown | undefined;
  /** Any data, also what a chart or a table of yours is drawn from. */
  output?: unknown | undefined;
  /** Why it failed. */
  error?: string | undefined;
}
/** What a SourceItem shows. */
export interface ChatSourcePart {
  type: "source";
  title: string;
  href: string;
  /** Its number, from 1. */
  index?: number | undefined;
  host?: string | undefined;
  date?: string | undefined;
  /** The passage that was used. */
  quote?: string | undefined;
}
/** What an Attachment shows. */
export interface ChatFilePart {
  type: "file";
  name: string;
  /** In bytes. */
  size?: number | undefined;
  /** Such as "image/png". */
  mediaType?: string | undefined;
  /** The address of a picture. */
  src?: string | undefined;
  /** What somebody has just chosen. */
  file?: File | undefined;
}
/** What a ChatNotice shows. */
export interface ChatNoticePart {
  type: "notice";
  kind: "error" | "stopped" | "offline" | "limit" | "declined" | "cut-off" | "info";
  title?: string | undefined;
  text?: string | undefined;
  /** What the server said. */
  details?: string | undefined;
  /** When it can be tried again, as a time stamp. */
  until?: number | undefined;
}

/** A piece of a turn, with the fields that the component for it takes. They stand in their order. */
export type ChatPart =
  ChatTextPart | ChatReasoningPart | ChatToolPart | ChatSourcePart | ChatFilePart | ChatNoticePart;

/** What one side says before the other does. */
export interface ChatTurn {
  id: string;
  from: "user" | "assistant" | "system";
  parts: readonly ChatPart[];
  /** `"pending"` is a question that waits for its turn, or an answer without a first word. */
  status: RunStatus;
  /** A time stamp in milliseconds. */
  createdAt: number;
  /** Which of its versions this is, from 0, and how many there are. */
  version: { index: number; count: number };
}

/** A line in the list of chats. */
export interface ChatSummary {
  id: string;
  /** Empty until the first answer is there. */
  title: string;
  /** A time stamp in milliseconds. */
  updatedAt: number;
  /** `"running"` while an answer is written in it. */
  status: RunStatus;
}

/** All that a chat has to know and to do. The demo is one, and yours is another. */
export interface ChatAdapter {
  /** The open chat as it is read. Of a turn with several versions it has the one that is looked at. */
  messages: readonly ChatTurn[];
  status: ChatStatus;
  /** Gives `false`, or a promise of it, for what couldn't be sent. PromptInput then keeps the text. */
  send: (text: string, options?: { files?: readonly File[] | undefined }) => unknown;
  /** Ends the answer that is being written, and keeps what is there. */
  stop: () => void;
  /** Goes on with an answer that was stopped. */
  resume: () => void;
  /** Answers again, and keeps the answer before as a version. Takes the id of the answer or its question. */
  retry: (id: string) => void;
  /** Asks a question in other words. The old one stays as a version, with all that followed it. */
  edit: (id: string, text: string) => void;
  /** Shows another version of a turn, from 0, and what followed that one. */
  showVersion: (id: string, index: number) => void;
  /** Begins as at first. */
  reset: () => void;
  /** The chats of the history, the newest first. */
  chats: readonly ChatSummary[];
  /** The one of them that is open, `null` for a new one without a question. */
  chatId: string | null;
  openChat: (id: string) => void;
  /** Opens an empty one. It comes into the history with its first question. */
  newChat: () => void;
  renameChat: (id: string, title: string) => void;
  deleteChat: (id: string) => void;
  /** Brings a deleted one back to its place. */
  restoreChat: (id: string) => void;
}

/** What an answer of the demo does. Its steps come one after the other. */
export type DemoStep =
  | ChatTextPart
  /** It takes as long as its text, and `takes` milliseconds more: 0 by default, and 1200 without a text. */
  | { type: "reasoning"; text: string; takes?: number | undefined }
  /** It runs for `takes` milliseconds, 1200 by default. With an `error` it fails. */
  | (Omit<ChatToolPart, "status" | keyof Timed> & { takes?: number | undefined })
  | ChatSourcePart
  | ChatFilePart
  /** With an `error`, a `limit` or `offline` the answer has failed. `lasts` milliseconds later is its `until`. */
  | (Omit<ChatNoticePart, "until"> & { lasts?: number | undefined })
  | { type: "pause"; ms: number };

export interface DemoAnswer {
  steps: readonly DemoStep[];
  /** What comes when it is asked for again. Without it the same comes. */
  again?: readonly DemoStep[] | undefined;
  /** What a chat is called that begins with this one. Default: the first words of the question. */
  title?: string | undefined;
}

export interface DemoScript {
  /** Answers to the questions with one of the words in `when`. The first that fits is taken. */
  answers?: readonly (DemoAnswer & { when: readonly string[] })[] | undefined;
  /** The answer to all other questions. */
  otherwise: DemoAnswer;
  /**
   * What each answer says first, so that nobody takes it for a real one. Default `"This is a sample.
   * Connect a model to get real answers."`
   */
  intro?: string | undefined;
}

/** A turn of a conversation that is there from the start. */
export interface DemoTurn extends Pick<ChatTurn, "id" | "from" | "parts" | "createdAt"> {
  /** Default `"done"`. */
  status?: "done" | "error" | "stopped" | undefined;
  /** How an answer goes on that is `"stopped"`. A text that comes first goes on where the last one ends. */
  rest?: readonly DemoStep[] | undefined;
}

export interface DemoHistoryChat extends Pick<ChatSummary, "id" | "title" | "updatedAt"> {
  messages: readonly DemoTurn[];
}

export interface DemoChatOptions {
  script: DemoScript;
  /** The conversation that is open at first. Default: an empty one. */
  initial?: readonly DemoTurn[] | undefined;
  /** The history. */
  chats?: readonly DemoHistoryChat[] | undefined;
  /** The one of `chats` that is open at first, in place of `initial`. */
  defaultChatId?: string | undefined;
  /** 2 is twice as fast, and 0 gives each answer at once. Default `1`. */
  speed?: number | undefined;
}

/** How long the first word takes, in milliseconds. */
const FIRST = 600;

/** A change of an answer, so many milliseconds after the one before it. */
interface Beat {
  wait: number;
  change: (parts: readonly ChatPart[], now: number) => readonly ChatPart[];
}

/** An answer on its way, or one that was stopped on it. */
interface Play {
  beats: readonly Beat[];
  /** The next one, and when that is due. */
  at: number;
  due: number;
  parts: readonly ChatPart[];
  timer?: ReturnType<typeof setTimeout> | undefined;
}

/** Where a chat goes on, each time with another turn. Which of them is looked at is `shown`. */
interface Place {
  next: Branch[];
  shown: number;
}
interface Branch extends Place {
  turn: ChatTurn;
  before: Place;
  play?: Play | undefined;
  rest?: readonly DemoStep[] | undefined;
}
interface Thread extends Place {
  id: string;
  title: string;
  updatedAt: number;
  /** A question that came during an answer. */
  waiting?: ChatTurn | undefined;
}

const textPart = (text: string): ChatTextPart => ({ type: "text", text });

/** The parts, with a change to those that run. */
const settle = (
  parts: readonly ChatPart[],
  change: (part: ChatReasoningPart | ChatToolPart) => Partial<ChatToolPart>,
): readonly ChatPart[] =>
  parts.map((part) =>
    "status" in part && part.status === "running"
      ? ({ ...part, ...change(part) } as ChatPart)
      : part,
  );

/** What the steps do and when, always the same for the same `seed`. */
function beatsOf(steps: readonly DemoStep[], seed: string, goesOn = false): Beat[] {
  const random = seeded(seedOf(seed));
  const beats: Beat[] = [];
  let pause = FIRST;
  const add = (change: Beat["change"], wait = 0) => {
    beats.push({ wait: pause + wait, change });
    pause = 0;
  };
  /** A few words at a time, as a network brings them, with a longer gap now and then. */
  const write = (text: string, isNew: boolean) => {
    const words = text.match(/\s*\S{1,12}|\s+$/gu) ?? [];
    for (let begins = isNew; words.length > 0; begins = false) {
      const piece = words.splice(0, 1 + Math.floor(random() * 4)).join("");
      const last = begins ? textPart("") : undefined;
      add(
        (parts) => {
          const whole = last ? [...parts, last] : parts;
          const { text, ...part } = whole.at(-1) as ChatTextPart;
          return [...whole.slice(0, -1), { ...part, text: text + piece }];
        },
        Math.round(20 + random() * 70 + (random() < 0.1 ? 230 : 0)),
      );
    }
  };
  steps.forEach((step, i) => {
    if (step.type === "pause") pause += step.ms;
    else if (step.type === "text") write(step.text, i > 0 || !goesOn);
    else if (step.type === "reasoning") {
      const { text, takes = text ? 0 : 1200 } = step;
      const begun = { type: "reasoning", text: "", status: "running" } as const;
      add((parts, now) => [...parts, { ...begun, startedAt: now }]);
      write(text, false);
      add((parts, now) => settle(parts, () => ({ status: "done", endedAt: now })), takes);
    } else if (step.type === "tool") {
      const { takes = 1200, output, summary, error, ...call } = step;
      const status = error === undefined ? "done" : "error";
      add((parts, now) => [...parts, { ...call, status: "running", startedAt: now }], 150);
      add(
        (parts, now) => settle(parts, () => ({ status, output, summary, error, endedAt: now })),
        takes,
      );
    } else if (step.type === "notice") {
      const { lasts, ...notice } = step;
      add((parts, now) => {
        return [...parts, lasts === undefined ? notice : { ...notice, until: now + lasts }];
      }, 150);
    } else add((parts) => [...parts, step], 150);
  });
  return beats;
}

const failures: readonly string[] = ["error", "limit", "offline"];
const hasFailed = (parts: readonly ChatPart[]) =>
  parts.some((part) => part.type === "notice" && failures.includes(part.kind));

const textOf = ({ parts }: ChatTurn): string =>
  parts
    .filter((part) => part.type === "text")
    .map(({ text }) => text)
    .join("\n\n");

/** The first words of a question, or the name of its file, for a title. */
function headOf(turn: ChatTurn): string {
  const file = turn.parts.find((part) => part.type === "file");
  const line = (textOf(turn).trim().split("\n")[0] || file?.name) ?? "";
  const signs = [...line];
  return signs.length <= 40
    ? line
    : `${signs
        .slice(0, 40)
        .join("")
        .replace(/\s+\S*$/, "")}…`;
}

/** The turns on the way that is looked at, from the first to the last. */
function pathOf(thread: Thread): Branch[] {
  const path: Branch[] = [];
  for (let at = thread.next[thread.shown]; at; at = at.next[at.shown]) path.push(at);
  return path;
}

/**
 * Keeps the chats of a demo and writes its answers, outside of React. Nothing leaves the page, and
 * nothing of it is kept.
 */
export function createDemoChat(options: DemoChatOptions) {
  let { script, speed = 1 } = options;
  let threads: Thread[] = [];
  let trash = new Map<string, { thread: Thread; place: number; wasOpen: boolean }>();
  /** The open one. A new one isn't among `threads` until it has a question. */
  let open: Thread;
  let ids = 0;
  let isMounted = false;
  let snapshot: Pick<ChatAdapter, "messages" | "status" | "chats" | "chatId"> | undefined;
  /** The answers that are being written. */
  const running = new Map<Branch, Thread>();
  const listeners = new Set<() => void>();

  const nextId = () => `demo-${++ids}`;
  const changed = () => {
    snapshot = undefined;
    for (const listener of listeners) listener();
  };
  const introOf = () =>
    textPart(script.intro ?? "This is a sample. Connect a model to get real answers.");
  const isRunning = (thread: Thread) => [...running.values()].includes(thread);

  /** Puts a turn at a place, beside those that are there, and looks at it. */
  function put(turn: ChatTurn, before: Place): Branch {
    const branch: Branch = { turn, before, next: [], shown: 0 };
    before.shown = before.next.push(branch) - 1;
    return branch;
  }
  const turnOf = (from: ChatTurn["from"], parts: readonly ChatPart[], status: RunStatus) => {
    const version = { index: 0, count: 1 };
    return { id: nextId(), from, parts, status, createdAt: Date.now(), version };
  };
  function threadOf({ messages, ...chat }: DemoHistoryChat): Thread {
    const thread: Thread = { ...chat, next: [], shown: 0 };
    let at: Place = thread;
    for (const { rest, status = "done", ...turn } of messages) {
      const branch = put({ ...turn, status, version: { index: 0, count: 1 } }, at);
      branch.rest = rest;
      at = branch;
    }
    return thread;
  }
  const newThread = (messages: readonly DemoTurn[] = []) =>
    threadOf({ id: nextId(), title: "", updatedAt: 0, messages });

  function begin() {
    const { initial, chats = [], defaultChatId } = options;
    ids = 0;
    trash = new Map();
    threads = chats.map(threadOf);
    open = threads.find(({ id }) => id === defaultChatId) ?? newThread(initial);
  }
  begin();

  /** Does what is due, and comes back for the rest. */
  function goOn(branch: Branch, thread: Thread) {
    const play = branch.play as Play;
    const { beats } = play;
    clearTimeout(play.timer);
    // More than one after a while in the background, where timers come late.
    while (play.at < beats.length && (speed === 0 || play.due <= Date.now())) {
      const beat = beats[play.at++] as Beat;
      play.parts = beat.change(play.parts, play.due);
      play.due += (beats[play.at]?.wait ?? 0) / (speed || 1);
    }
    const { at, parts } = play;
    if (at < beats.length) {
      if (at > 0) branch.turn = { ...branch.turn, parts, status: "running" };
      if (isMounted) play.timer = setTimeout(tick, play.due - Date.now(), branch, thread);
      return;
    }
    thread.updatedAt = Date.now();
    end(branch, hasFailed(parts) ? "error" : "done", parts);
    const first = pathOf(thread).find(({ turn }) => turn.from === "user");
    if (!thread.title && first) thread.title = answerTo(first.turn).title ?? headOf(first.turn);
    askNext(thread);
  }
  function tick(branch: Branch, thread: Thread) {
    goOn(branch, thread);
    changed();
  }
  function start(branch: Branch, thread: Thread, beats: readonly Beat[]) {
    const wait = (beats[0]?.wait ?? 0) / (speed || 1);
    branch.play = { beats, at: 0, due: Date.now() + wait, parts: branch.turn.parts };
    running.set(branch, thread);
    goOn(branch, thread);
  }
  function end(branch: Branch, status: RunStatus, parts: readonly ChatPart[]) {
    running.delete(branch);
    branch.turn = { ...branch.turn, status, parts };
  }
  /** Ends what is written in a chat. */
  function halt(thread: Thread) {
    const now = Date.now();
    for (const [branch, its] of running) {
      if (its !== thread) continue;
      const { timer, parts } = branch.play as Play;
      clearTimeout(timer);
      end(
        branch,
        "stopped",
        settle(parts, () => ({ status: "stopped", endedAt: now })),
      );
    }
  }

  function answerTo(question: ChatTurn): DemoAnswer {
    const text = textOf(question).toLowerCase();
    const fits = (word: string) => text.includes(word.toLowerCase());
    return script.answers?.find(({ when }) => when.some(fits)) ?? script.otherwise;
  }
  function answer(question: Branch, thread: Thread) {
    const { steps, again = steps } = answerTo(question.turn);
    const time = question.next.length;
    const beats = beatsOf(
      [introOf(), ...(time > 0 ? again : steps)],
      `${textOf(question.turn)} ${time}`,
    );
    start(put(turnOf("assistant", [], "pending"), question), thread, beats);
  }
  function ask(turn: ChatTurn, before: Place, thread: Thread) {
    thread.updatedAt = Date.now();
    answer(put({ ...turn, status: "done" }, before), thread);
  }
  /** Asks the question that waits, once nothing is being written. */
  function askNext(thread: Thread) {
    const { waiting } = thread;
    if (!waiting || isRunning(thread)) return;
    thread.waiting = undefined;
    ask(waiting, pathOf(thread).at(-1) ?? thread, thread);
  }

  const find = (id: string) => pathOf(open).find(({ turn }) => turn.id === id);
  const reworded = ({ parts }: ChatTurn, text: string): readonly ChatPart[] => [
    ...parts.filter((part) => part.type === "file"),
    textPart(text),
  ];

  const actions: Omit<ChatAdapter, "messages" | "status" | "chats" | "chatId"> = {
    send(text, { files = [] } = {}) {
      const words = text.trim();
      if ((!words && files.length === 0) || open.waiting) return false;
      const parts: ChatPart[] = files.map((file) => {
        const { name, size, type } = file;
        return { type: "file", name, size, mediaType: type, file };
      });
      if (words) parts.push(textPart(words));
      if (!threads.includes(open)) threads.unshift(open);
      open.waiting = turnOf("user", parts, "pending");
      askNext(open);
      changed();
      return true;
    },
    stop() {
      halt(open);
      askNext(open);
      changed();
    },
    resume() {
      const branch = pathOf(open).at(-1);
      if (branch?.turn.status !== "stopped") return;
      const { play, turn, rest } = branch;
      if (play) {
        // It takes as long as it would have, and doesn't count the time in between.
        const now = Date.now();
        const wait = (play.beats[play.at]?.wait ?? 0) / (speed || 1);
        const rested = now + wait - play.due;
        play.due += rested;
        play.parts = settle(play.parts, ({ startedAt = now }) => ({
          startedAt: startedAt + rested,
        }));
        branch.turn = { ...turn, parts: play.parts, status: play.at > 0 ? "running" : "pending" };
        running.set(branch, open);
        goOn(branch, open);
      } else {
        const goesOn = turn.parts.at(-1)?.type === "text";
        start(
          branch,
          open,
          beatsOf(rest ?? [{ type: "pause", ms: 0 }, introOf()], turn.id, goesOn),
        );
      }
      changed();
    },
    retry(id) {
      const branch = find(id);
      const question = branch?.turn.from === "assistant" ? branch.before : branch;
      if (!question || !("turn" in question)) return;
      halt(open);
      answer(question as Branch, open);
      changed();
    },
    edit(id, text) {
      const words = text.trim();
      const { waiting } = open;
      const branch = find(id);
      if (!words) return;
      if (waiting?.id === id) open.waiting = { ...waiting, parts: reworded(waiting, words) };
      else if (branch?.turn.from === "user") {
        halt(open);
        if (!threads.includes(open)) threads.unshift(open);
        ask(turnOf("user", reworded(branch.turn, words), "done"), branch.before, open);
      }
      changed();
    },
    showVersion(id, index) {
      const before = find(id)?.before;
      if (!before) return;
      before.shown = Math.min(Math.max(0, index), before.next.length - 1);
      changed();
    },
    reset() {
      silence();
      running.clear();
      begin();
      changed();
    },
    openChat(id) {
      open = threads.find((thread) => thread.id === id) ?? open;
      changed();
    },
    newChat() {
      open = newThread();
      changed();
    },
    renameChat(id, title) {
      const thread = threads.find((it) => it.id === id);
      if (thread && title.trim()) thread.title = title.trim();
      changed();
    },
    deleteChat(id) {
      const place = threads.findIndex((thread) => thread.id === id);
      const thread = threads[place];
      if (!thread) return;
      threads.splice(place, 1);
      // What is being written in it goes on, and is there when it comes back.
      trash.set(id, { thread, place, wasOpen: thread === open });
      if (thread === open) open = newThread();
      changed();
    },
    restoreChat(id) {
      const found = trash.get(id);
      if (!found) return;
      trash.delete(id);
      threads.splice(found.place, 0, found.thread);
      // Unless another one was opened or begun since.
      if (found.wasOpen && !threads.includes(open)) open = found.thread;
      changed();
    },
  };

  /** No timer is left. What is being written can go on. */
  function silence() {
    for (const branch of running.keys()) clearTimeout(branch.play?.timer);
  }

  return {
    actions,
    read() {
      if (snapshot) return snapshot;
      const path = pathOf(open);
      for (const branch of path) {
        const { turn, before } = branch;
        const { index, count } = turn.version;
        // A turn that is the same stays the same object, for a `memo`.
        if (index !== before.shown || count !== before.next.length)
          branch.turn = { ...turn, version: { index: before.shown, count: before.next.length } };
      }
      const messages = path.map(({ turn }) => turn);
      const last = messages.at(-1);
      const state = last?.from === "assistant" ? last.status : "done";
      if (open.waiting) messages.push(open.waiting);
      snapshot = {
        messages,
        status:
          state === "pending"
            ? "submitted"
            : state === "running"
              ? "streaming"
              : state === "error"
                ? "error"
                : "idle",
        chats: threads
          .map((thread): ChatSummary => {
            const { id, title, updatedAt } = thread;
            return { id, title, updatedAt, status: isRunning(thread) ? "running" : "done" };
          })
          .sort((a, b) => b.updatedAt - a.updatedAt),
        chatId: threads.includes(open) ? open.id : null,
      };
      return snapshot;
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /** Takes another script and speed from now on. */
    update(next: Pick<DemoChatOptions, "script" | "speed">) {
      script = next.script;
      speed = next.speed ?? 1;
    },
    /** Lets the timers run, and gives what ends them all. */
    mount() {
      isMounted = true;
      for (const [branch, thread] of running) tick(branch, thread);
      return () => {
        isMounted = false;
        silence();
      };
    },
  };
}
