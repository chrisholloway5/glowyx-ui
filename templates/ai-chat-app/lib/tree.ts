import type { Answer, Chat, Entry, Question, Turn } from "./types";

/** What a first question follows. */
export const ROOT = "";

const keyOf = (entry: Entry) => entry.after ?? ROOT;

/** What follows what, in the order in which it was written. */
export function followersOf(entries: readonly Entry[]): ReadonlyMap<string, readonly Entry[]> {
  const map = new Map<string, Entry[]>();
  for (const entry of entries) {
    const list = map.get(keyOf(entry));
    if (list) list.push(entry);
    else map.set(keyOf(entry), [entry]);
  }
  return map;
}

/** The conversation as it is read: from each fork the way that is looked at. */
export function turnsOf({ entries, shown }: Pick<Chat, "entries" | "shown">): Turn[] {
  const followers = followersOf(entries);
  const chosen = (after: string) => {
    const list = followers.get(after) ?? [];
    return { list, entry: list.find(({ id }) => id === shown[after]) ?? list.at(-1) };
  };
  const turns: Turn[] = [];
  const met = new Set<string>();
  let after = ROOT;
  for (;;) {
    const { list, entry: question } = chosen(after);
    // A file that somebody brought along could go round in a circle.
    if (question?.from !== "you" || met.has(question.id)) return turns;
    met.add(question.id);
    const next = chosen(question.id);
    const answer = next.entry?.from === "assistant" ? next.entry : undefined;
    turns.push({
      question,
      questions: list.map(({ id }) => id),
      answer,
      answers: next.list.map(({ id }) => id),
    });
    if (!answer) return turns;
    after = answer.id;
  }
}

/** With another entry, which is then the one that is looked at. */
export function withEntry(chat: Chat, entry: Entry): Chat {
  return {
    ...chat,
    entries: [...chat.entries, entry],
    shown: { ...chat.shown, [keyOf(entry)]: entry.id },
  };
}

/** With one answer changed, and all others the same objects as before. */
export function withAnswer(chat: Chat, id: string, change: (answer: Answer) => Answer): Chat {
  const at = chat.entries.findIndex((entry) => entry.id === id);
  const answer = chat.entries[at];
  if (answer?.from !== "assistant") return chat;
  const entries = chat.entries.slice();
  entries[at] = change(answer);
  return { ...chat, entries };
}

/** What another tab has stored, with what was asked in this one meanwhile. The answer with this id is written here. */
export function joined(theirs: Chat, mine: Chat, answerId: string): Chat {
  const known = new Set(theirs.entries.map(({ id }) => id));
  const answer = mine.entries.find(({ id }) => id === answerId);
  const next = {
    ...theirs,
    changed: Math.max(theirs.changed, mine.changed),
    entries: [
      ...theirs.entries.map((entry) => (answer && entry.id === answerId ? answer : entry)),
      ...mine.entries.filter(({ id }) => !known.has(id)),
    ],
    shown: { ...theirs.shown, ...mine.shown },
  };
  return { ...next, questions: turnsOf(next).length };
}

export const questionOf = (chat: Chat, answer: Answer): Question | undefined =>
  chat.entries.find(
    (entry): entry is Question => entry.id === answer.after && entry.from === "you",
  );

/** What a conversation is called until it has a better name: how its first question begins. */
export function titleOf(question: string): string {
  const line = question.replace(/\s+/g, " ").trim();
  if (line.length <= 48) return line;
  return `${line.slice(0, line.lastIndexOf(" ", 47) > 20 ? line.lastIndexOf(" ", 47) : 47)} …`;
}
