import { useEffect, useSyncExternalStore } from "react";
import { site } from "@/content/site";
import { ask } from "./ask";
import { readAll, readOne, remove, removeAll, write } from "./database";
import { filesReady, forgetFiles, ownFile } from "./files";
import { fit } from "./fit";
import { newId } from "./id";
import { settings } from "./settings";
import { alone, aloneAfter, hear, isAnswering, tell } from "./tabs";
import { joined, questionOf, titleOf, turnsOf, withAnswer, withEntry } from "./tree";
import type { Answer, Asked, Chat, Head, Piece, Question } from "./types";

/*
 * All conversations, and everything that can be done with them. They are kept in the browser (lib/database.ts), and
 * answered by the server (lib/ask.ts). Pages read them with `useHeads` and `useChat`, and call the functions below.
 */

/** How often the page is drawn while an answer comes, and how often it is stored, in milliseconds. */
const DRAWN = 40;
const STORED = 1000;
const SEEDED = `${site.keptAs}-samples`;

interface State {
  /** Whether it is known which conversations there are. */
  ready: boolean;
  heads: readonly Head[];
  /** Those that were opened. `null` for one that isn't there. */
  chats: ReadonlyMap<string, Chat | null>;
  /** Those that get an answer now, in this tab. */
  answering: ReadonlySet<string>;
  /** Whether the browser keeps them. If not, they are gone when the page is closed. */
  keeps: boolean;
}

const nothing: State = {
  ready: false,
  heads: [],
  chats: new Map(),
  answering: new Set(),
  keeps: true,
};
let state = nothing;
let starting: Promise<void> | undefined;
const listeners = new Set<() => void>();

interface Run {
  stopper: AbortController;
  /** Resolves when the last piece of it is in the conversation. */
  over: Promise<void>;
}

const running = new Map<string, Run>();

function become(next: Partial<State>) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

const headOf = ({ entries: _, shown: __, ...head }: Chat): Head => head;
const newestFirst = (heads: readonly Head[]) => [...heads].sort((a, b) => b.changed - a.changed);

/** Puts a conversation into the state, as it is now. */
function hold(chat: Chat) {
  const chats = new Map(state.chats).set(chat.id, chat);
  const head = headOf(chat);
  const heads = state.heads.some(({ id }) => id === chat.id)
    ? state.heads.map((each) => (each.id === chat.id ? head : each))
    : [...state.heads, head];
  become({ chats, heads: newestFirst(heads) });
}

async function store(chat: Chat) {
  try {
    await write({ heads: [headOf(chat)], chats: [chat] });
    if (!state.keeps) become({ keeps: true });
    tell({ kind: "changed", id: chat.id });
  } catch {
    if (state.keeps) become({ keeps: false });
  }
}

async function start() {
  try {
    let heads = await readAll<Head>("heads");
    if (heads.length === 0 && !localStorage.getItem(SEEDED)) heads = await addSamples();
    become({ ready: true, heads: newestFirst(heads) });
  } catch {
    // Private windows of some browsers, or no room. All works, until the page is closed.
    const { sampleChats } = await import("@/content/samples");
    const samples = sampleChats(Date.now());
    become({
      ready: true,
      keeps: false,
      heads: newestFirst(samples.map(headOf)),
      chats: new Map(samples.map((chat) => [chat.id, chat])),
    });
  }
}

/** The conversations that come with the app, so that there is something to look at. */
async function addSamples(): Promise<Head[]> {
  const { sampleChats } = await import("@/content/samples");
  const samples = sampleChats(Date.now());
  await write({ heads: samples.map(headOf), chats: samples });
  localStorage.setItem(SEEDED, "there");
  return samples.map(headOf);
}

/** Resolves once it is known which conversations there are. */
export function chatsReady(): Promise<void> {
  if (!starting) {
    starting = start().then(sendWaiting);
    hear((news) => {
      if (news.kind === "stop") running.get(news.id)?.stopper.abort();
      if (news.kind === "changed") void takeOver(news.id);
      if (news.kind === "gone" || news.kind === "cleared") {
        const ids = news.kind === "gone" ? [news.id] : allIds();
        const written = ids.filter((id) => running.has(id));
        // One that was written here may have been stored once more before the news came.
        void forget(ids)
          .then(() => remove(["heads", "chats"], written))
          .catch(() => {});
      }
    });
    window.addEventListener("online", () => void sendWaiting());
  }
  return starting;
}

/** Another tab has changed one. */
async function takeOver(id: string) {
  const [head, chat] = await Promise.all([
    readOne<Head>("heads", id),
    state.chats.has(id) ? readOne<Chat>("chats", id) : undefined,
  ]).catch(() => []);
  if (running.has(id)) {
    // What is said in it is written here. Its name and its place may come from there.
    if (head)
      change(id, (last) => ({
        ...last,
        pinned: head.pinned,
        ...(head.named && { title: head.title, named: true }),
      }));
  } else if (chat) hold(chat);
  else if (head) {
    become({ heads: newestFirst([...state.heads.filter((each) => each.id !== id), head]) });
  }
}

const allIds = () => [...new Set([...state.heads.map(({ id }) => id), ...state.chats.keys()])];

/** Takes some out of the state, and stops what is written in them. Resolves once nothing is any more. */
async function forget(ids: readonly string[]) {
  const runs = ids.flatMap((id) => running.get(id) ?? []);
  for (const { stopper } of runs) stopper.abort();
  const chats = new Map(state.chats);
  for (const id of ids) chats.set(id, null);
  become({ chats, heads: state.heads.filter(({ id }) => !ids.includes(id)) });
  await Promise.all(runs.map(({ over }) => over));
}

/** Opens one. Gives `null` for one that isn't in this browser. */
export async function openChat(id: string): Promise<Chat | null> {
  await chatsReady();
  const known = state.chats.get(id);
  if (known !== undefined) return known;
  let chat = (await readOne<Chat>("chats", id).catch(() => undefined)) ?? null;
  // It may have come meanwhile.
  const meanwhile = state.chats.get(id);
  if (meanwhile) return meanwhile;
  if (chat && !(await isAnswering(id))) {
    // The page was closed while an answer came.
    for (const entry of chat.entries) {
      if (entry.from === "assistant" && entry.state === "running")
        chat = withAnswer(chat, entry.id, ended("closed"));
    }
  }
  become({ chats: new Map(state.chats).set(id, chat) });
  return chat;
}

const ended =
  (trouble: "closed" | "lost") =>
  (answer: Answer): Answer => ({ ...quiet(answer), state: "failed", trouble });

/** Nothing in it runs any more. */
const quiet = (answer: Answer): Answer => ({
  ...answer,
  ...(answer.thinking && { thinking: { to: Date.now(), ...answer.thinking } }),
  ...(answer.steps && {
    steps: answer.steps.map((step) =>
      step.state === "running" ? { ...step, state: "error" as const } : step,
    ),
  }),
});

const stopped = (answer: Answer): Answer => ({ ...quiet(answer), state: "stopped" });

function change(id: string, work: (chat: Chat) => Chat): Chat | undefined {
  const chat = state.chats.get(id);
  if (!chat) return;
  const next = work(chat);
  if (next !== chat) hold(next);
  return next;
}

/** Files that go with a question: what is said of them there. */
const noted = (ids: readonly string[]): Question["files"] =>
  ids.flatMap((id) => {
    const file = ownFile(id);
    return file ? [{ id, name: file.name, size: file.size }] : [];
  });

/** Begins a conversation, and gives its id at once. */
export function beginChat(text: string, files: readonly string[] = []): string {
  const id = newId("c");
  hold({ id, title: titleOf(text), changed: Date.now(), questions: 0, entries: [], shown: {} });
  put(id, null, text, noted(files));
  return id;
}

/** Asks the next question. Gives `false` while an answer is on its way. */
export function askNext(id: string, text: string, files: readonly string[] = []): boolean {
  const chat = state.chats.get(id);
  if (!chat || running.has(id)) return false;
  const last = turnsOf(chat).at(-1);
  // A question without an answer has nothing that another could follow. One that runs is written by another tab.
  if (last && (!last.answer || last.answer.state === "running")) return false;
  put(id, last?.answer?.id ?? null, text, noted(files));
  return true;
}

/** Puts a question in other words. The one before stays beside it, with all that followed. An answer that comes stops. */
export function putAnew(id: string, questionId: string, text: string) {
  const before = state.chats.get(id)?.entries.find((entry) => entry.id === questionId);
  if (before?.from !== "you") return;
  put(id, before.after, text, before.files);
}

function put(id: string, after: string | null, text: string, files: Question["files"]) {
  const question: Question = { id: newId("q"), from: "you", after, at: Date.now(), text, files };
  change(id, (chat) => {
    const next = withEntry(chat, question);
    return { ...next, changed: question.at, questions: turnsOf(next).length };
  });
  answerTo(id, question.id);
}

/** Asks the same question once more. The answer before stays beside the new one. */
export function askAgain(id: string, questionId: string) {
  answerTo(id, questionId);
}

/** Tries once more to get an answer of which nothing has come. */
export function tryAgain(id: string, answerId: string) {
  change(id, (chat) =>
    withAnswer(chat, answerId, ({ from, after }) => ({
      id: answerId,
      from,
      after,
      at: Date.now(),
      text: "",
      state: "running",
      way: settings().way,
    })),
  );
  void run(id, answerId);
}

function answerTo(id: string, questionId: string) {
  const answer: Answer = {
    id: newId("a"),
    from: "assistant",
    after: questionId,
    at: Date.now(),
    text: "",
    state: navigator.onLine ? "running" : "waiting",
    way: settings().way,
  };
  const chat = change(id, (last) => withEntry(last, answer));
  if (answer.state === "running") void run(id, answer.id);
  else if (chat) void store(chat);
}

/** Goes on with an answer that broke off, from its last word. */
export function goOn(id: string, answerId: string) {
  if (running.has(id)) return;
  change(id, (chat) =>
    withAnswer(chat, answerId, ({ trouble: _, says: __, until: ___, ...answer }) => ({
      ...answer,
      state: "running",
    })),
  );
  void run(id, answerId, { goesOn: true });
}

/** Gives the assistant leave to do what it asked for, or refuses it. What it asked for has to be done by then. */
export function settle(id: string, answerId: string, given: boolean, file?: string) {
  if (running.has(id)) return;
  const chat = change(id, (last) =>
    withAnswer(last, answerId, (answer) => ({
      ...answer,
      state: "running",
      ...(answer.request && { request: { ...answer.request, given, file } }),
    })),
  );
  const answer = chat?.entries.find((entry) => entry.id === answerId);
  if (answer?.from !== "assistant" || !answer.request) return;
  void run(id, answerId, { goesOn: true, leave: { id: answer.request.id, given } });
}

/** Stops the answer that is on its way, also when another tab writes it. What is there stays. */
export function stop(id: string) {
  const here = running.get(id);
  if (here) here.stopper.abort();
  else tell({ kind: "stop", id });
}

const waitingIn = (chat: Chat | null | undefined) =>
  chat?.entries.find((entry) => entry.from === "assistant" && entry.state === "waiting");

/** Questions that were asked without a connection go out as soon as there is one. */
async function sendWaiting() {
  if (!navigator.onLine) return;
  for (const { id } of state.heads) {
    const kept = state.chats.get(id) ?? (await readOne<Chat>("chats", id).catch(() => undefined));
    if (!kept || !waitingIn(kept) || (await isAnswering(id))) continue;
    if (!state.chats.get(id)) hold(kept);
    // Looked up once more: it may have gone out while this one was waited for.
    const waiting = waitingIn(state.chats.get(id));
    if (!waiting || running.has(id)) continue;
    change(id, (last) =>
      withAnswer(last, waiting.id, (answer) => ({ ...answer, state: "running" })),
    );
    // There may be another one after it.
    void run(id, waiting.id, { yields: true }).then(sendWaiting);
  }
}

interface RunOptions {
  /** Whether it is left to another tab that is writing in the same conversation. If not, that one stops. */
  yields?: boolean;
  goesOn?: boolean;
  leave?: Asked["leave"];
}

async function askedFor(chat: Chat, answer: Answer, { goesOn, leave }: RunOptions): Promise<Asked> {
  await filesReady();
  const question = questionOf(chat, answer);
  const turns = turnsOf(chat);
  const until = turns.findIndex((turn) => turn.question.id === question?.id);
  const past = turns.slice(0, until + 1);
  const messages = past.flatMap((turn): Asked["messages"] => [
    { from: "you", text: turn.question.text },
    ...(turn.answer && turn.question !== question
      ? [{ from: "assistant" as const, text: turn.answer.text }]
      : []),
  ]);
  const files = new Set(past.flatMap((turn) => turn.question.files.map((file) => file.id)));
  const { way, manner, pretend } = settings();
  const before = (past.at(-1)?.answers.indexOf(answer.id) ?? 0) || 0;
  return fit({
    messages,
    files: [...files].flatMap((id) => {
      const file = ownFile(id);
      return file ? [{ id, name: file.name, text: file.text }] : [];
    }),
    manner,
    way: goesOn ? answer.way : way,
    before: Math.max(0, before),
    ...(goesOn && { soFar: answer.text }),
    ...(leave && { leave }),
    ...(pretend && !leave && { pretend }),
  });
}

function run(id: string, answerId: string, options: RunOptions = {}): Promise<void> {
  const before = running.get(id);
  before?.stopper.abort();
  const stopper = new AbortController();
  const write = () => writeAnswer(id, answerId, options, stopper.signal);
  const work = async () => {
    await before?.over;
    const isAlone = await alone(id, write);
    if (!isAlone && !options.yields) {
      tell({ kind: "stop", id });
      const writeOn = async () => {
        const theirs = await readOne<Chat>("chats", id).catch(() => undefined);
        if (theirs) change(id, (mine) => joined(theirs, mine, answerId));
        await write();
      };
      // It throws when this one is stopped before the other has ended.
      await aloneAfter(id, stopper.signal, writeOn).catch(writeOn);
    }
    if (running.get(id)?.stopper === stopper) running.delete(id);
    become({ answering: new Set(running.keys()) });
    if (!isAlone && options.yields) void takeOver(id);
  };
  const over = work();
  running.set(id, { stopper, over });
  become({ answering: new Set(running.keys()) });
  return over;
}

async function writeAnswer(id: string, answerId: string, options: RunOptions, signal: AbortSignal) {
  let waiting: Piece[] = [];
  let drawing: ReturnType<typeof setTimeout> | undefined;
  let storing = Date.now();
  let isOver = false;
  /** What becomes of it when it doesn't come to its end. */
  let broken = ended("lost");

  const draw = () => {
    clearTimeout(drawing);
    drawing = undefined;
    const pieces = waiting;
    waiting = [];
    const chat = change(id, (last) =>
      pieces.reduce((next, piece) => withPiece(next, answerId, piece), last),
    );
    if (chat && Date.now() - storing > STORED) {
      storing = Date.now();
      void store(chat);
    }
  };

  try {
    const chat = state.chats.get(id);
    const answer = chat?.entries.find((entry) => entry.id === answerId);
    if (!chat || answer?.from !== "assistant") return;
    void store(chat);
    for await (const piece of ask(await askedFor(chat, answer, options), signal)) {
      waiting.push(piece);
      isOver ||= piece.kind === "end" || piece.kind === "error";
      drawing ??= setTimeout(draw, DRAWN);
    }
  } catch (error) {
    if (error instanceof SyntaxError)
      broken = (last) => ({
        ...quiet(last),
        state: "failed",
        trouble: "failed",
        says: error.message,
      });
    else if (!navigator.onLine)
      broken = (last) => (last.text ? ended("lost")(last) : { ...quiet(last), state: "waiting" });
  }
  draw();
  // Behind its last piece nothing can go wrong any more.
  if (!isOver) {
    change(id, (last) => withAnswer(last, answerId, signal.aborted ? stopped : broken));
  }
  const chat = state.chats.get(id);
  if (chat) await store(chat);
}

/** The conversation with another piece of an answer in it. */
function withPiece(chat: Chat, answerId: string, piece: Piece): Chat {
  if (piece.kind === "title") {
    return chat.named || chat.questions > 1 ? chat : { ...chat, title: piece.text.slice(0, 80) };
  }
  return withAnswer(chat, answerId, (answer) => {
    switch (piece.kind) {
      case "thought":
        return {
          ...answer,
          thought: (answer.thought ?? "") + piece.text,
          thinking: answer.thinking ?? { from: Date.now() },
        };
      case "text":
        return {
          ...answer,
          text: answer.text + piece.text,
          ...(answer.thinking && { thinking: { to: Date.now(), ...answer.thinking } }),
        };
      case "step": {
        const { kind: _, ...step } = piece;
        const steps = answer.steps ?? [];
        return {
          ...answer,
          ...(answer.thinking && { thinking: { to: Date.now(), ...answer.thinking } }),
          steps: steps.some((each) => each.id === step.id)
            ? steps.map((each) => (each.id === step.id ? step : each))
            : [...steps, step],
        };
      }
      case "source": {
        const others = (answer.sources ?? []).filter(({ index }) => index !== piece.source.index);
        return { ...answer, sources: [...others, piece.source].sort((a, b) => a.index - b.index) };
      }
      case "request":
        return { ...answer, request: piece.request };
      case "used": {
        const { read, written } = answer.used ?? { read: 0, written: 0 };
        return { ...answer, used: { read: read + piece.read, written: written + piece.written } };
      }
      case "end":
        if (piece.why === "refused" || piece.why === "length")
          return { ...answer, state: "failed", trouble: piece.why };
        return { ...answer, state: piece.why };
      case "error":
        return {
          ...answer,
          state: "failed",
          trouble: piece.why,
          ...(piece.says && { says: piece.says }),
          ...(piece.wait && { until: Date.now() + piece.wait * 1000 }),
        };
      default:
        return answer;
    }
  });
}

/** Looks at another way in which a question was put or answered, and at what followed that one. */
export function look(id: string, after: string, entryId: string) {
  const chat = change(id, (last) => {
    const next = { ...last, shown: { ...last.shown, [after]: entryId } };
    return { ...next, questions: turnsOf(next).length };
  });
  if (chat) void store(chat);
}

export async function rename(id: string, title: string) {
  if (!(await openChat(id))) return;
  const chat = change(id, (last) => ({ ...last, title, named: true }));
  if (chat) await store(chat);
}

export async function pin(id: string, pinned: boolean) {
  if (!(await openChat(id))) return;
  const chat = change(id, (last) => ({ ...last, pinned }));
  if (chat) await store(chat);
}

/** Deletes one, and gives a function that brings it back. */
export async function drop(id: string): Promise<(() => Promise<void>) | undefined> {
  running.get(id)?.stopper.abort();
  const found = await openChat(id);
  if (!found) return;
  const chat = {
    ...found,
    // What was on its way has been stopped by this.
    entries: found.entries.map((entry) =>
      entry.from === "assistant" && entry.state === "running" ? stopped(entry) : entry,
    ),
  };
  void forget([id]);
  await remove(["heads", "chats"], [id]).catch(() => {});
  tell({ kind: "gone", id });
  return async () => {
    hold(chat);
    await store(chat);
  };
}

/** Every conversation as a whole, to search in and to take along. */
export async function allChats(): Promise<Chat[]> {
  await chatsReady();
  const stored = await readAll<Chat>("chats").catch(() => []);
  const here = new Map(stored.map((chat) => [chat.id, chat]));
  // What is in this page is newer than what is stored.
  for (const [id, chat] of state.chats) if (chat) here.set(id, chat);
  return state.heads.flatMap(({ id }) => here.get(id) ?? []);
}

/** Deletes all conversations and files that this browser keeps. */
export async function dropAll() {
  void forget(allIds());
  forgetFiles();
  await removeAll().catch(() => {});
  tell({ kind: "cleared" });
}

/** Brings the samples back that came with the app. */
export async function bringSamples() {
  const { sampleChats } = await import("@/content/samples");
  for (const chat of sampleChats(Date.now())) {
    if (state.heads.some(({ id }) => id === chat.id)) continue;
    hold(chat);
    await store(chat);
  }
}

function listen(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const useStore = () =>
  useSyncExternalStore(
    listen,
    () => state,
    () => nothing,
  );

/** Which conversations there are, the newest first. */
export function useHeads(): Pick<State, "ready" | "heads" | "keeps"> {
  useEffect(() => void chatsReady(), []);
  return useStore();
}

/** Whether an answer is on its way in a conversation. */
export const useAnswering = (id: string): boolean =>
  useSyncExternalStore(
    listen,
    () => state.answering.has(id),
    () => false,
  );

/** One conversation: `undefined` until it is known, `null` when it isn't in this browser. */
export function useChat(id: string | null): Chat | null | undefined {
  useEffect(() => {
    if (id) void openChat(id);
  }, [id]);
  return useSyncExternalStore(
    listen,
    () => (id ? state.chats.get(id) : null),
    () => undefined,
  );
}
