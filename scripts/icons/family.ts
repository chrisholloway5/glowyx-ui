/**
 * Writes the drawings of families: the same thing with a plus, a tick, a lock and so on. Run:
 * `node scripts/icons/family.ts [things]`, without any for all of them. `--dry` only says what it
 * would do.
 *
 * `families/<thing>.json` says what the thing is and which badges make sense for it, and
 * `families/badges.json` what each badge means. What this writes are drawings like all others, to be
 * changed by hand where a member needs a solution of its own: a file that isn't as this script wrote
 * it is left alone. When a table has changed, the files that still are as the table of the last
 * commit had them are written again.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { type DrawingSource, iconsFolder, type ShapeSource } from "./drawing.ts";

const folder = join(import.meta.dirname, "families");
const repo = join(import.meta.dirname, "..", "..");

/** A badge, and what it does to a thing's name. In the tags, {} stands for the thing. */
export interface Badge {
  part: string;
  title: string;
  tags: readonly string[];
  /** What it means, for the list of what is still to draw. */
  shows: string;
  /** It points in reading direction. */
  mirror?: true;
  /** A sign or a note that would read backwards in a mirror: a thing that carries it doesn't turn round. */
  reads?: true;
}
export type Badges = Readonly<Record<string, Badge>>;

/** A thing and the badges it is drawn with. */
export interface Family {
  /** Where its ids begin: `file` for `file-plus`. */
  id: string;
  title: string;
  category: string;
  /** What people call it, the most usual name first. The tags are made of these. */
  names: readonly string[];
  mirror?: true;
  /** The thing without a badge. */
  shapes: readonly ShapeSource[];
  badges: readonly string[];
  /**
   * The middle of a badge that lies on the thing, in a circle or a speech bubble, and how much larger
   * it is there: 1.25 keeps its lines on whole pixels. Default: bottom right, as large as it is.
   */
  inside?: readonly [x: number, y: number, scale?: number];
  /** The middle of a badge that stands where the thing has nothing, between two ear cups for instance. */
  at?: readonly [x: number, y: number];
  /** The badges stand at the top right, where a telephone receiver has nothing. Default: bottom right. */
  corner?: "top";
  /** What is different for some badges. */
  own?: Readonly<Record<string, Partial<Omit<DrawingSource, "id">>>>;
}

/** Four to seven tags: all that the badge means for the first name, then for the others. */
function tagsOf(names: readonly string[], badge: Badge): string[] {
  const all = names.flatMap((name) => badge.tags.map((tag) => tag.replace("{}", name)));
  return [...new Set(all)].slice(0, names.length > 1 ? 6 : 4);
}

/** The middle of the badges as their parts have it. */
const MIDDLE = 18.75;

/** From the bottom right to the top right, with a gap that is round at the bottom instead. */
const AT_TOP: Omit<ShapeSource, "part"> = {
  move: [0, -13.5],
  clear: { rect: [13.5, 12, 12, 12, 3.75] },
};

/** A badge in its place. */
function placed(part: string, { inside, at, corner }: Family): ShapeSource {
  // These two are always where they are.
  if (part === "slash" || part === "badge-dot") return { part };
  if (inside) {
    const [x, y, scale] = inside;
    return { part, inside: true, ...(scale && { scale }), move: [x - MIDDLE, y - MIDDLE] };
  }
  if (at) return { part, clear: 0, move: [at[0] - MIDDLE, at[1] - MIDDLE] };
  return corner === "top" ? { part, ...AT_TOP } : { part };
}

/** The drawings of a family. */
export function membersOf(family: Family, badges: Badges): DrawingSource[] {
  return family.badges.map((name) => {
    const badge = badges[name];
    if (!badge) throw new Error(`${family.id}: there is no badge "${name}" in badges.json`);
    const own = family.own?.[name] ?? {};
    const mirror = badge.mirror || (family.mirror && !badge.reads);
    return {
      id: `${family.id}-${name}`,
      title: `${family.title} ${badge.title}`,
      category: family.category,
      tags: tagsOf(family.names, badge),
      ...(mirror && { mirror }),
      shapes: [...family.shapes, placed(badge.part, family)],
      ...own,
    };
  });
}

const WIDTH = 100;
const comma = (at: number, { length }: readonly unknown[]) => (at < length - 1 ? 1 : 0);
/** JSON as the formatter leaves it: what fits stays on its line, with the comma that follows it. */
function text(value: unknown, indent = "", before = 0, after = 0): string {
  const flat = (one: unknown): string => {
    if (Array.isArray(one)) return `[${one.map(flat).join(", ")}]`;
    if (typeof one !== "object" || one === null) return JSON.stringify(one);
    const pairs = Object.entries(one).map(
      ([key, inner]) => `${JSON.stringify(key)}: ${flat(inner)}`,
    );
    return `{ ${pairs.join(", ")} }`;
  };
  const line = flat(value);
  const isTop = indent === "" && !Array.isArray(value);
  if (!isTop && indent.length + before + line.length + after <= WIDTH) return line;
  const inner = `${indent}  `;
  if (Array.isArray(value)) {
    return `[\n${value.map((one, at) => inner + text(one, inner, 0, comma(at, value))).join(",\n")}\n${indent}]`;
  }
  if (typeof value !== "object" || value === null) return line;
  const lines = Object.entries(value).map(([key, one], at, all) => {
    const name = `${JSON.stringify(key)}: `;
    return `${inner}${name}${text(one, inner, name.length, comma(at, all))}`;
  });
  return `{\n${lines.join(",\n")}\n${indent}}`;
}
export const fileOf = (drawing: DrawingSource) => `${text(drawing)}\n`;

/** Both tables as they were in the last commit, or nothing for one that wasn't there. */
function committed(name: string): string | undefined {
  const path = relative(repo, join(folder, `${name}.json`)).replaceAll("\\", "/");
  try {
    return execFileSync("git", ["show", `HEAD:${path}`], {
      cwd: repo,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    return;
  }
}

export interface Outcome {
  written: string[];
  /** Written again, because the table has changed. */
  renewed: string[];
  /** Changed by hand, or drawn before there was a table. */
  kept: string[];
}

/**
 * Writes the members of a family into `to`. `before` are the same members as an earlier table made
 * them: a file that still is as it was then may be written again.
 */
export function writeFamily(
  members: readonly DrawingSource[],
  before: readonly DrawingSource[] = [],
  { to = iconsFolder, dry = false }: { to?: string; dry?: boolean } = {},
): Outcome {
  const earlier = new Map(before.map((one) => [one.id, fileOf(one)]));
  const outcome: Outcome = { written: [], renewed: [], kept: [] };
  for (const member of members) {
    const file = join(to, `${member.id}.json`);
    const now = fileOf(member);
    const there = existsSync(file)
      ? readFileSync(file, "utf8").replaceAll("\r\n", "\n")
      : undefined;
    if (there === now) continue;
    if (there !== undefined && there !== earlier.get(member.id)) {
      outcome.kept.push(member.id);
      continue;
    }
    if (!dry) writeFileSync(file, now);
    (there === undefined ? outcome.written : outcome.renewed).push(member.id);
  }
  return outcome;
}

/** The things that have a table. */
export const familyIds = () =>
  readdirSync(folder)
    .filter((name) => name.endsWith(".json") && name !== "badges.json")
    .map((name) => name.slice(0, -5))
    .sort();

const readTable = <T>(name: string) =>
  JSON.parse(readFileSync(join(folder, `${name}.json`), "utf8")) as T;
export const readBadges = () => readTable<Badges>("badges");
export const readFamily = (id: string) => readTable<Family>(id);

function run(args: string[]): void {
  const dry = args.includes("--dry");
  const names = args.filter((arg) => !arg.startsWith("--"));
  const badges = readBadges();
  const oldBadges = JSON.parse(committed("badges") ?? "{}") as Badges;
  for (const name of names.length > 0 ? names : familyIds()) {
    const old = committed(name);
    const family = readFamily(name);
    if (family.id !== name) throw new Error(`families/${name}.json calls itself "${family.id}"`);
    let before: DrawingSource[] = [];
    if (old) {
      const was = JSON.parse(old) as Family;
      before = membersOf(
        { ...was, badges: was.badges.filter((one) => one in oldBadges) },
        oldBadges,
      );
    }
    const { written, renewed, kept } = writeFamily(membersOf(family, badges), before, { dry });
    const parts = [
      written.length > 0 && `${written.length} ${dry ? "to write" : "written"}`,
      renewed.length > 0 && `${renewed.length} ${dry ? "to write again" : "written again"}`,
      kept.length > 0 && `${kept.length} left as they are (${kept.join(", ")})`,
    ].filter(Boolean);
    console.log(`${name}: ${parts.join(", ") || "nothing to do"}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    run(process.argv.slice(2));
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
