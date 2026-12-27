/**
 * Writes the names of all emoji into packages/ui/src/lib/emoji-en.ts from Unicode's own data:
 * `node scripts/emoji/write.ts`. For another language: `node scripts/emoji/write.ts de emoji-de.ts`, with the
 * language's code in CLDR and the file to write. The names of the nine groups stay English there: translate them by hand.
 *
 * The emoji and their order are from the newest version of Emoji, the names and words from the release of CLDR below.
 * For an update, raise that number first: the emoji of a new version have no names in an older release. A second run
 * over the same data writes the same text.
 */
import { writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const CLDR = "release-49";

const ours = join(import.meta.dirname, "..", "..", "packages/ui/src/lib/emoji-en.ts");
const [language = "en", target = language === "en" ? ours : ""] = process.argv.slice(2);
if (!target) throw new Error("Say which file to write.");

async function read(address: string): Promise<string> {
  const answer = await fetch(address);
  if (!answer.ok) throw new Error(`${address} answers ${answer.status}.`);
  return answer.text();
}

const cldr = (folder: string) =>
  read(
    `https://raw.githubusercontent.com/unicode-org/cldr/${CLDR}/common/${folder}/${language}.xml`,
  );
const [test, licence, ...annotations] = await Promise.all([
  read("https://www.unicode.org/Public/emoji/latest/emoji-test.txt"),
  read("https://www.unicode.org/license.txt"),
  cldr("annotations"),
  cldr("annotationsDerived"),
]);

const TONES = /[\u{1F3FB}-\u{1F3FF}]/gu;
/** CLDR writes its emoji without the sign that asks for a picture. */
const bare = (char: string) => char.replaceAll("\uFE0F", "");

const names = new Map<string, string>();
const words = new Map<string, string[]>();
const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
for (const [, char = "", isName, raw = ""] of annotations
  .join("\n")
  .matchAll(/<annotation cp="([^"]+)"( type="tts")?>([^<]*)</g)) {
  const text = raw.replace(/&(\w+);/g, (all, name: string) => entities[name] ?? all);
  if (isName) names.set(char, text);
  else words.set(char, text.split(" | "));
}

const version = /^# Version: (\S+)/m.exec(test)?.[1];
const groups: { label: string; chars: string[] }[] = [];
const toned = new Set<string>();
for (const line of test.split("\n")) {
  const label = line.startsWith("# group: ") && line.slice("# group: ".length).trim();
  if (label) groups.push({ label, chars: [] });
  const code = /^([0-9A-F ]+?) *; fully-qualified/.exec(line)?.[1];
  if (!code) continue;
  const char = String.fromCodePoint(...code.split(" ").map((one) => Number.parseInt(one, 16)));
  // Five tones, and for two people each with each: one flag says it all.
  if (char.search(TONES) >= 0) toned.add(bare(char.replace(TONES, "")));
  else groups.at(-1)?.chars.push(char);
}

const lower = (text: string) => text.toLocaleLowerCase(language);
const parts = (text: string) =>
  lower(text)
    .split(/[^\p{L}\p{N}\p{M}]+/u)
    .filter(Boolean);

let nameless = 0;
function lineOf(char: string): string[] {
  const name = names.get(bare(char));
  if (name === undefined) {
    nameless++;
    return [];
  }
  const inName = new Set(parts(name));
  const others = new Map<string, string>();
  for (const word of words.get(bare(char)) ?? []) {
    const own = parts(word);
    // A search reads the name too, so what stands there needn't stand here again.
    if (own.length > 0 && own.every((part) => inName.has(part))) continue;
    if (!others.has(lower(word))) others.set(lower(word), word);
  }
  const line = [name, ...others.values()];
  if (line.some((text) => /[|`\\$,]/.test(text.replaceAll(", ", "")))) {
    throw new Error(`${char} has a sign in its words that the file needs for itself.`);
  }
  const flag = toned.has(bare(char)) ? "|1" : "";
  return [`${char}|${name}|${[...others.values()].join(",")}${flag}`];
}

const filled = groups
  // Skin tones and hair by themselves.
  .filter(({ label }) => label !== "Component")
  .map(({ label, chars }) => ({
    id: label.toLowerCase().replace(/[^a-z]+/g, "-"),
    label: label.replace(/ & (.)/, (_, letter: string) => ` and ${letter.toLowerCase()}`),
    lines: chars.flatMap(lineOf),
  }));

// The words are looked at above. These stand in the code too: in a comment, and between quotation marks.
if (licence.includes("*/")) throw new Error("The licence has a sign in it that ends a comment.");
if (!/^\d+(?:\.\d+)*$/.test(version ?? "")) throw new Error(`"${version}" is no version of Emoji.`);
for (const { label } of filled) {
  if (!/^[A-Za-z ]+$/.test(label)) throw new Error(`"${label}" is no name of a group.`);
}

const all = filled.reduce((sum, { lines }) => sum + lines.length, 0);
const own = basename(target).replace(/\.\w+$/, "");
const notice = licence
  .trim()
  .split("\n")
  .map((line) => ` * ${line.trim()}`.trimEnd())
  .join("\n");

const text = `/*!
 * The names and words are from the Unicode CLDR data files.
 *
${notice}
 */

/*
 * Written by scripts/emoji/write.ts from Emoji ${version} and CLDR ${CLDR.replace("release-", "")}. Don't edit it: run the script again.
 * It is only ever loaded with import(), when somebody opens a panel of emoji. No file imports a value from it.
 */

/** One emoji. A list of five values and no object, because there are some ${Math.round(all / 100) * 100} of them. */
export type EmojiEntry = readonly [
  /** The emoji itself, a family or a flag of several parts too. */
  char: string,
  /** What a screen reader says. */
  name: string,
  /** What else people call it, with commas between. A word of its name isn't repeated here. */
  words: string,
  /** Its place in \`groups\`. */
  group: number,
  /**
   * \`1\` when it comes in five skin tones. The tone, U+1F3FB to U+1F3FF, stands after each
   * \`\\p{Emoji_Modifier_Base}\`, where it takes the place of a U+FE0F. The hands between two people are the one
   * exception.
   */
  tones: 0 | 1,
];

/** The names of all emoji in one language. */
export interface EmojiData {
  /** The version of Emoji, such as \`"${version}"\`. */
  version: string;
  groups: readonly { id: string; label: string }[];
  /** In Unicode's order, which the keyboards of phones follow too. */
  emoji: readonly EmojiEntry[];
}

/** By group: a line for each emoji with its name, other words and, if it has skin tones, a 1. */
const GROUPS: readonly (readonly [id: string, label: string, lines: string])[] = [
${filled.map(({ id, label, lines }) => `  [\n    "${id}",\n    "${label}",\n    \`${lines.join("\n")}\`,\n  ],`).join("\n")}
];

/** The names of all emoji in ${new Intl.DisplayNames("en", { type: "language" }).of(language)}. */
export const ${own.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase())}: EmojiData = {
  version: "${version}",
  groups: GROUPS.map(([id, label]) => ({ id, label })),
  emoji: GROUPS.flatMap(([, , lines], group) =>
    lines.split("\\n").map((line): EmojiEntry => {
      const [char = "", name = "", words = "", tones] = line.split("|");
      return [char, name, words, group, tones ? 1 : 0];
    }),
  ),
};
`;
writeFileSync(target === ours ? ours : resolve(target), text);
console.log(`Emoji ${version}: ${all} emoji in ${filled.length} groups`);
if (nameless > 0) console.log(`${nameless} more have no name in ${language} yet and are left out`);
