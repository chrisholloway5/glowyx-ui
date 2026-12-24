/**
 * How Changesets writes packages/ui/CHANGELOG.md (.changeset/config.json names this file).
 * The default generator starts every note with a commit hash, which tells a reader nothing, and puts
 * hundreds of notes in one row. Here a long release gets headings: what to know before updating, what
 * is new by group, and what changed.
 */
import type { Item } from "../../apps/docs/src/content/item.ts";
import { categories } from "../../apps/docs/src/content/kinds.ts";
import { loadItems } from "../items/load.ts";

const bumps = ["major", "minor", "patch"] as const;
type Bump = (typeof bumps)[number];

export interface Note {
  /** The name of its file without ".md". For a new piece that is the piece's id. */
  id: string;
  type: Bump;
  summary: string;
}

/** The most notes that are easy to read in one row. */
const SHORT = 12;

const BREAKING = "### Before you update";
const NEW = "### New";
const CHANGES = "### Changes and fixes";
/** For functions, which have no page in the docs and so no group there. */
const HELPERS = "Functions and helpers";
const groups = [...Object.values(categories), HELPERS].map((name) => `#### ${name}`);

const hasHeadings = (summary: string) => /^#{1,6} /m.test(summary);
const isBreaking = (summary: string) => /^\W*Breaking:/.test(summary);

/** A note becomes a bullet. One long enough to have headings is printed as written. */
function bullet(summary: string): string {
  if (hasHeadings(summary)) return summary;
  const [first, ...rest] = summary.split("\n");
  return [`- ${first}`, ...rest.map((line) => (line.trim() ? `  ${line}` : ""))].join("\n");
}

/** Puts the name of what is new first: "Add Banner: a message" becomes "**Banner**: a message". */
function nameNew(summary: string): string | undefined {
  const [, name, text] =
    /^Add (?!to )([^:\n]+): (.+)$/s.exec(summary) ?? /^\*\*([^*]+):\*\* (.+)$/s.exec(summary) ?? [];
  // "Add variables for type: twelve sizes" has no name in it.
  return name && /^\S*[A-Z`]/.test(name) ? `**${name}**: ${text}` : undefined;
}

/** Does the same for a piece that changed: "Add to Banner a link" or "Banner: a link". */
function nameChanged(summary: string, titles: readonly string[]): string {
  const added = summary.startsWith("Add to ");
  const text = added ? summary.slice("Add to ".length) : summary;
  const [title] = titles
    .filter((name) => text.startsWith(`${name}: `) || (added && text.startsWith(`${name} `)))
    .sort((a, b) => b.length - a.length);
  return title ? `**${title}**: ${text.slice(title.length).replace(/^:? /, "")}` : summary;
}

/** The lines with a name come first, sorted by it. The others keep their order. */
function byName(a: string, b: string): number {
  const [first, second] = [a, b].map((line) => /^\*\*(.+?)\*\*/.exec(line)?.[1]);
  if (!first || !second) return Number(!first) - Number(!second);
  return first.localeCompare(second, "en");
}

/** The heading for something new. What is for the whole library has no group, and stands before them. */
function headingOf(item: Item | undefined): string {
  if (!item) return NEW;
  if (item.kind !== "lib") return `#### ${categories[item.category]}`;
  return `#### ${item.id.startsWith("use-") ? categories.hooks : HELPERS}`;
}

/** A long release as one text. */
function underHeadings(notes: readonly Note[], items: readonly Item[]): string {
  const titles = items.map(({ title }) => title);
  const opening: string[] = [];
  const lists = new Map<string, string[]>();
  for (const heading of [BREAKING, NEW, ...groups, CHANGES]) lists.set(heading, []);

  for (const { id, summary } of notes) {
    const line = nameNew(summary);
    if (hasHeadings(summary)) opening.push(summary);
    else if (isBreaking(summary)) lists.get(BREAKING)?.push(summary);
    else if (line) lists.get(headingOf(items.find((item) => item.id === id)))?.push(line);
    else lists.get(CHANGES)?.push(nameChanged(summary, titles));
  }

  const hasGroups = groups.some((heading) => lists.get(heading)?.length);
  const sections = [...lists].flatMap(([heading, lines]) => {
    if (lines.length > 0) return [heading, lines.sort(byName).map(bullet).join("\n")];
    return heading === NEW && hasGroups ? [heading] : [];
  });
  return [...opening, ...sections].join("\n\n");
}

/** What to print in the place of each note. Changesets leaves out what is empty, headings too. */
export function releaseLines(notes: readonly Note[], items: readonly Item[]): string[] {
  const ofType = (type: Bump) => notes.filter((note) => note.type === type);
  if (notes.length > SHORT) {
    const [first] = bumps.flatMap(ofType);
    return notes.map((note) => (note === first ? underHeadings(notes, items) : ""));
  }
  const place = ({ summary }: Note) => (hasHeadings(summary) ? 0 : isBreaking(summary) ? 1 : 2);
  const left = new Map(
    bumps.map((type) => [type, ofType(type).sort((a, b) => place(a) - place(b))] as const),
  );
  return notes.map(({ type }) => bullet(left.get(type)?.shift()?.summary ?? ""));
}

let asked: Note[] = [];
let answer: Promise<string[]> | undefined;

/**
 * Changesets asks for one note after the other without waiting. All are answered after the last
 * question, so that they can be put in order. There is one public package, so they are one release's.
 */
function getReleaseLine({ id, summary }: Omit<Note, "type">, type: Bump): Promise<string> {
  const place = asked.push({ id, type, summary }) - 1;
  answer ??= Promise.resolve().then(async () => {
    const notes = asked;
    asked = [];
    answer = undefined;
    return releaseLines(notes, await loadItems());
  });
  return answer.then((lines) => lines[place] ?? "");
}

/** For the same reason no release only passes on another's. */
function getDependencyReleaseLine(): string {
  return "";
}

export default { getReleaseLine, getDependencyReleaseLine };
