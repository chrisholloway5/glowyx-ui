/**
 * What a preset's or a style's file holds: its classes, and the same rules as plain CSS, so that a page
 * can show each class without Tailwind reading the file. Plain Node reads this too.
 *
 * Such a file has rules in one of two forms: `.corners-square { … }`, and Tailwind's
 * `@utility shadow-soft-1 { … }`, which may hold rules of its own.
 */

/** What shows best what a class does. */
export type Sample = "box" | "fill" | "glass" | "shape" | "text" | "motion" | "chart";

export interface ThemeClass {
  name: string;
  /** What the file says over it, or the word it shares with its neighbours. "" when nothing sorts them. */
  group: string;
  sample: Sample;
  /** It changes something in dark mode alone. */
  darkOnly: boolean;
  /** The variables it sets by day. Of one that only changes something in dark mode, those by night. */
  sets: readonly (readonly [name: string, value: string])[];
}

interface Rule {
  /** What stands before the brace: selectors, or an at-rule. "" for the file itself. */
  head: string;
  /** Its own declarations, each ending in ";". */
  body: string;
  inner: Rule[];
  /** The comment right before it. */
  note: string;
}

/** Where the comment or the quoted text that begins at `from` ends. */
function endOf(css: string, from: number): number {
  if (css.startsWith("/*", from)) {
    const end = css.indexOf("*/", from + 2);
    return end < 0 ? css.length : end + 2;
  }
  let at = from + 1;
  while (at < css.length && css[at] !== css[from]) at += css[at] === "\\" ? 2 : 1;
  return at + 1;
}

function parse(css: string): Rule {
  const file: Rule = { head: "", body: "", inner: [], note: "" };
  const open = [file];
  let text = "";
  let note = "";
  for (let at = 0; at < css.length; ) {
    const sign = css[at] as string;
    const rule = open.at(-1) ?? file;
    if (css.startsWith("/*", at) || sign === '"' || sign === "'") {
      const end = endOf(css, at);
      if (sign === "/") note = css.slice(at + 2, end - 2).trim();
      else text += css.slice(at, end);
      at = end;
      continue;
    }
    if (sign === "{") {
      const inner: Rule = { head: text.replace(/\s+/g, " ").trim(), body: "", inner: [], note };
      rule.inner.push(inner);
      open.push(inner);
    } else if (sign === ";" || sign === "}") {
      const said = text.replace(/\s+/g, " ").trim();
      if (said) rule.body += `${said};`;
      if (sign === "}" && open.length > 1) open.pop();
    } else {
      text += sign;
    }
    if (sign === "{" || sign === ";" || sign === "}") {
      text = "";
      note = "";
    }
    at += 1;
  }
  return file;
}

/** The classes of modes and themes, which only say where a rule holds. */
const AROUND = /^(?:dark|light|wireframe|framed|theme-.*)$/;

/** The classes that a rule is about, without what stands between brackets: `.a :where(.dark)` is about `.a`. */
function namesIn({ head }: Rule): string[] {
  if (head.startsWith("@utility ")) {
    const name = head.slice("@utility ".length).trim();
    // One that takes a value, `glow-*`, has no end of classes.
    return name.includes("*") ? [] : [name];
  }
  if (head.startsWith("@") || head.startsWith("&")) return [];
  const outside = head.replace(/\((?:[^()]|\([^()]*\))*\)/g, "");
  return [...outside.matchAll(/\.([a-z][\w-]*)/g)]
    .map(([, name = ""]) => name)
    .filter((name) => !AROUND.test(name));
}

/** All declarations of a rule and of what stands in it. */
const allOf = (rule: Rule): string => rule.body + rule.inner.map(allOf).join("");

/** What a rule says of the element itself, and not of what it draws before or after itself. */
const onItself = (rule: Rule): string =>
  /::?(?:before|after)\b/.test(rule.head) ? "" : rule.body + rule.inner.map(onItself).join("");

const samples: readonly (readonly [Sample, RegExp])[] = [
  ["chart", /--chart-/],
  ["motion", /(?:^|;)(?:animation|transition)(?:-\w+)*:/],
  ["shape", /(?:^|;)(?:clip-path|(?:-webkit-)?mask(?:-\w+)*):/],
  ["text", /(?:^|;)(?:text-shadow|-webkit-text-[\w-]+|(?:-webkit-)?background-clip:\s*text)/],
  ["glass", /(?:^|;)(?:-webkit-)?backdrop-filter:/],
  ["fill", /(?:^|;)background(?:-image|-color)?:/],
];
const sampleOf = (declared: string): Sample =>
  samples.find(([, says]) => says.test(declared))?.[0] ?? "box";

export interface SetVariable {
  name: string;
  /** Where nothing is said of a mode, the value holds in both. */
  light?: string;
  dark?: string;
}

/**
 * A value that takes one colour by day and another by night, as it is in one of the two, over our own theme:
 * `mix(var(--glowyx-if-light, a) var(--glowyx-if-dark, b), c)` is `mix(a, c)` by day.
 */
function inOneMode(value: string, mode: "light" | "dark"): string {
  let text = value;
  for (;;) {
    const [start, which] = /var\(--glowyx-if-(light|dark),/.exec(text) ?? [];
    if (start === undefined) break;
    const from = text.indexOf(start);
    let end = from + start.length;
    for (let depth = 1; depth > 0 && end < text.length; end += 1) {
      if (text[end] === "(") depth += 1;
      if (text[end] === ")") depth -= 1;
    }
    const chosen = which === mode ? text.slice(from + start.length, end - 1).trim() : "";
    text = `${text.slice(0, from)}${chosen}${text.slice(end)}`;
  }
  return text
    .replace(/var\(--glowyx-(?:light|dark)-[\w-]+, ((?:[^()]|\([^()]*\))+)\)/g, "$1")
    .replace(/ +(?=[ ,)])/g, "");
}

/** Every variable that some rules set, with its value by day and by night. */
function valuesIn(rules: readonly Rule[]): SetVariable[] {
  const found = new Map<string, { light?: string; dark?: string }>();
  const visit = (rule: Rule, night: boolean) => {
    // One that names both says the same of both.
    const dark =
      night || (/\.dark\b|^@variant dark/.test(rule.head) && !/:root|\.light\b/.test(rule.head));
    for (const [, said = "", text = ""] of rule.body.matchAll(/(--[\w-]+)\s*:\s*([^;]*);/g)) {
      const value = text.replace(/(?<=\() | (?=\))/g, "");
      const [, source, plain] = /^--glowyx-(light|dark)-([\w-]+)$/.exec(said) ?? [];
      const name = plain ? `--${plain}` : said;
      // What only chooses between the two says nothing new, and how much a night mixes is no colour.
      if (/^--glowyx-(?:if|base|dark-night)-/.test(said) || /^var\(--glowyx-if-/.test(value))
        continue;
      const values = found.get(name) ?? {};
      if (value.includes("--glowyx-if-")) {
        values.light ??= inOneMode(value, "light");
        values.dark ??= inOneMode(value, "dark");
      } else if (source ? source === "dark" : dark) values.dark ??= value;
      else values.light ??= value;
      found.set(name, values);
    }
    for (const inner of rule.inner) visit(inner, dark);
  };
  for (const rule of rules) visit(rule, false);
  return [...found].map(([name, values]) => ({ name, ...values }));
}

/** The variables that a file sets, whatever class or medium it does so for. */
export const variablesIn = (css: string): SetVariable[] => valuesIn([parse(css)]);

/** "shadow-soft-1" → "soft": the word between what all share and what counts them. */
const middleWord = (name: string) => name.split("-").slice(1, -1).join(" ");

const inWords = (id: string) => id.charAt(0).toUpperCase() + id.slice(1);

/** The classes of a file, in its order. */
export function classesOf(css: string): ThemeClass[] {
  const found = new Map<string, { rules: Rule[]; note: string; dark: boolean }>();
  let note = "";
  const visit = (rule: Rule) => {
    if (rule.note) note = rule.note;
    const names = namesIn(rule);
    if (names.length === 0) {
      if (!rule.head.startsWith("@keyframes")) rule.inner.forEach(visit);
      return;
    }
    const said = allOf(rule);
    const dark = /\.dark\b/.test(rule.head) || !/(?:^|;)(?!--glowyx-dark-)/.test(said.slice(0, -1));
    for (const name of new Set(names)) {
      const before = found.get(name);
      found.set(name, {
        rules: [...(before?.rules ?? []), rule],
        note: before?.note ?? note,
        dark: dark && (before?.dark ?? true),
      });
    }
  };
  visit(parse(css));

  const all = [...found];
  // A short comment before a run of classes is their heading. Anything longer explains one of them.
  const heading = (text: string) => (/^[^\n.:]{1,40}$/.test(text) ? text : "");
  const headed = new Set(all.map(([, { note: text }]) => heading(text))).size > 1;
  const counted = all.every(([name]) => /-(?:\d+|xs|sm|md|lg|xl)$/.test(name));
  const middles = new Set(all.map(([name]) => middleWord(name)));
  const sorted =
    !middles.has("") && (counted || (middles.size > 1 && middles.size * 3 <= all.length));
  return all.map(([name, { rules, note: text, dark }]) => ({
    name,
    group: headed ? heading(text) : sorted ? inWords(middleWord(name)) : "",
    sample: sampleOf(rules.map(onItself).join("")),
    darkOnly: dark,
    sets: valuesIn(rules).flatMap((set): [string, string][] => {
      const value = dark ? (set.light ?? set.dark) : set.light;
      return value === undefined ? [] : [[set.name, value]];
    }),
  }));
}

/** At-rules that only a build with Tailwind understands and that draw nothing by themselves. */
const FOR_TAILWIND = /^@(?:theme|source|import|reference|custom-variant|plugin|config)\b/;

function headOf(head: string): string {
  if (head.startsWith("@utility ")) return `.${head.slice("@utility ".length)}`;
  if (head === "@variant dark") return "&:where(.dark, .dark *)";
  return head;
}

function print(rule: Rule, only: ReadonlySet<string> | undefined): string {
  if (FOR_TAILWIND.test(rule.head)) return "";
  if (/^@utility .*\*$/.test(rule.head)) return "";
  const names = namesIn(rule);
  if (only && names.length > 0 && !names.some((name) => only.has(name))) return "";
  // Inside a class everything belongs to it.
  const within = names.length > 0 ? undefined : only;
  const inner = rule.inner.map((each) => print(each, within)).join("");
  if (!rule.head) return inner;
  if (!rule.body && !inner) return "";
  const text = `${headOf(rule.head)}{${rule.body}${inner}}\n`;
  // In the layer where Tailwind writes it, so that a class beside it still has its say.
  return rule.head.startsWith("@utility ") ? `@layer utilities{${text}}\n` : text;
}

/** The file as plain CSS, with all its classes or with `only` some. */
export const plainCss = (css: string, only?: readonly string[]): string =>
  print(parse(css), only && new Set(only));

/**
 * The classes that a card of the gallery shows: up to `count`, from as many groups as there are and
 * from all along the file. Of a preset, which changes a whole form, its first alone.
 */
export function forCard(all: readonly ThemeClass[], count: number): ThemeClass[] {
  const groups = [...new Set(all.map(({ group }) => group))];
  const pool =
    groups.length >= count
      ? groups.map((group) => {
          const own = all.filter((one) => one.group === group);
          return own[own.length >> 1] as ThemeClass;
        })
      : all;
  if (pool.length <= count) return [...pool];
  return Array.from(
    { length: count },
    (_, at) => pool[Math.floor((at * pool.length) / count)] as ThemeClass,
  );
}
