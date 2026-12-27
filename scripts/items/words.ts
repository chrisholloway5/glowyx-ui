/**
 * The English words that the pieces write themselves, read from their source: every prop whose comment
 * says `Default "Close"`, and every one of a set such as `labels`.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { sourceOf } from "../../apps/docs/src/content/source-file.ts";
import type { PieceWords, Words } from "../../apps/docs/src/content/words.ts";
import { field, list, type Node, nameOf, parse, walk } from "../docs/panel/tree.ts";

const repo = join(import.meta.dirname, "..", "..");
const SRC = "packages/ui/src";

interface Member {
  name: string;
  /** Its type as it is written. */
  type: string;
  comment: string;
}

/** What a type is made of: its own members, and other types with some names in or out. */
interface Shape {
  members: Member[];
  from: { name: string; only?: readonly string[]; not?: readonly string[] }[];
  /** A `Record`, whose names stand only in the constant that has its words. */
  isRecord?: boolean;
}

/** Words that the code holds: a list of them in a constant, or the defaults of a component's props. */
interface Held {
  /** What the constant or the component says of its type. */
  type: string;
  words: Map<string, string>;
  /** They are the defaults of props, and no constant. */
  areDefaults: boolean;
}

interface Source {
  file: string;
  types: Map<string, Shape>;
  held: Held[];
  /** The names that other files can take. */
  exported: ReadonlySet<string>;
}

/** The name of a type that holds nothing but words. */
const SETS = /\b[A-Z]\w*(?:Labels|Words|Texts?|Messages)\b/;

const literals = (node: Node | undefined, text: (node: Node) => string): string[] =>
  node ? [...text(node).matchAll(/"([^"]+)"/g)].map(([, name = ""]) => name) : [];

const nameIn = (key: Node | undefined) =>
  nameOf(key) ?? (typeof key?.value === "string" ? key.value : undefined);

/** Reads the words in the code of a file: for those whose comment doesn't say them. */
function readHeld(program: Node, text: (node: Node) => string): Held[] {
  const held: Held[] = [];
  const wordIn = (node: Node | undefined) => {
    if (node?.type === "Literal") return typeof node.value === "string" ? node.value : undefined;
    const isMade = node && /^(?:ArrowFunctionExpression|TemplateLiteral)$/.test(node.type);
    return isMade ? text(node).replace(/\s+/g, " ") : undefined;
  };
  const keep = (
    type: string,
    pairs: [Node | undefined, Node | undefined][],
    areDefaults = false,
  ) => {
    const words = new Map<string, string>();
    for (const [key, value] of pairs) {
      const [name, word] = [nameIn(key), wordIn(value)];
      if (name && word) words.set(name, word);
    }
    if (words.size > 0) held.push({ type, words, areDefaults });
  };
  walk(program, (node, above) => {
    if (node.type === "VariableDeclarator") {
      const init = field(node, "init");
      const isMeant = init && /^TS(?:Satisfies|As)Expression$/.test(init.type);
      const object = isMeant ? field(init, "expression") : init;
      if (object?.type !== "ObjectExpression") return;
      const pairs = list(object, "properties").map((each): [Node | undefined, Node | undefined] => [
        field(each, "key"),
        field(each, "value"),
      ]);
      const id = field(node, "id");
      keep(`${id ? text(id) : ""} ${isMeant ? text(init).slice(text(object).length) : ""}`, pairs);
    }
    if (node.type === "ObjectPattern") {
      const defaults = list(node, "properties").flatMap((each) => {
        const value = field(each, "value");
        return value?.type === "AssignmentPattern" ? [[field(each, "key"), value] as const] : [];
      });
      if (defaults.length === 0) return;
      // `const { empty = "None" } = props` says no type: the function round it does, or its forwardRef.
      const said = [node, ...[...above].reverse()].map(
        (each) =>
          field(each, "typeArguments") ??
          field(list(each, "params")[0], "typeAnnotation") ??
          (each === node ? field(node, "typeAnnotation") : undefined),
      );
      const type = said.find((each) => each && /\w(?:Props|Options)\b/.test(text(each)));
      keep(
        type ? text(type) : "",
        defaults.map(([key, value]) => [key, field(value, "right")]),
        true,
      );
    }
  });
  return held;
}

/** Reads the types of a file that are objects, with the comment on each member. */
function readTypes(file: string, code: string): Source {
  const { program, comments } = parse(code, file);
  const text = (node: Node) => code.slice(node.start, node.end);
  const commentOf = (node: Node) => {
    const last = comments.filter(({ end }) => end <= node.start).at(-1);
    return last && /^\s*$/.test(code.slice(last.end, node.start))
      ? code.slice(last.start, last.end)
      : "";
  };
  const membersOf = (nodes: readonly Node[]): Member[] =>
    nodes.flatMap((node) => {
      const name = nameIn(field(node, "key"));
      if (!name) return [];
      const type = field(field(node, "typeAnnotation"), "typeAnnotation");
      return [{ name, type: type ? text(type) : "() => void", comment: commentOf(node) }];
    });
  const shapeOf = (node: Node | undefined): Shape => {
    if (!node) return { members: [], from: [] };
    if (node.type === "TSTypeLiteral")
      return { members: membersOf(list(node, "members")), from: [] };
    if (node.type === "TSIntersectionType") {
      const parts = list(node, "types").map(shapeOf);
      return {
        members: parts.flatMap(({ members }) => members),
        from: parts.flatMap(({ from }) => from),
      };
    }
    // `{ [Name in keyof DateLabels]?: … }` has the names of the other type.
    if (node.type === "TSMappedType") {
      const [, name] = /\bin keyof (\w+)/.exec(text(node)) ?? [];
      return { members: [], from: name ? [{ name }] : [] };
    }
    const name = nameOf(field(node, "typeName") ?? field(node, "expression"));
    if (!name) return { members: [], from: [] };
    const given = list(field(node, "typeArguments"), "params");
    const [whole, names] = given;
    if (name === "Record") return { members: [], from: [], isRecord: true };
    if (!/^(?:Partial|Required|Readonly|Pick|Omit)$/.test(name)) {
      // `GroupProps<CheckoutContactOwnProps>` has the props of what stands in it.
      const inner = given.flatMap((each) => shapeOf(each).from);
      return { members: [], from: [{ name }, ...inner.filter((each) => !SETS.test(each.name))] };
    }
    const inner = shapeOf(whole);
    if (name !== "Pick" && name !== "Omit") return inner;
    const some = name === "Pick" ? "only" : "not";
    return {
      members: inner.members.filter(
        (member) => literals(names, text).includes(member.name) === (name === "Pick"),
      ),
      from: inner.from.map((each) => ({ ...each, [some]: literals(names, text) })),
    };
  };
  const types = new Map<string, Shape>();
  const exported = new Set<string>();
  for (const statement of list(program, "body")) {
    const node =
      statement.type === "ExportNamedDeclaration" ? field(statement, "declaration") : statement;
    const name = nameOf(field(node, "id"));
    if (!node || !name) continue;
    if (node.type === "TSInterfaceDeclaration") {
      types.set(name, {
        members: membersOf(list(field(node, "body"), "body")),
        from: list(node, "extends").flatMap((each) => shapeOf(each).from),
      });
    } else if (node.type === "TSTypeAliasDeclaration")
      types.set(name, shapeOf(field(node, "typeAnnotation")));
    else continue;
    if (node !== statement) exported.add(name);
  }
  return { file, types, held: readHeld(program, text), exported };
}

/** A member of a type, and where it is declared. */
interface Found {
  member: Member;
  home: Source;
  type: string;
}

/** Whether words are said to be of a type. A component names its Props, and its comments stand in OwnProps. */
const isAbout = (type: string) => {
  const name = new RegExp(`\\b${type.replace(/(?:Own)?Props$/, "(?:Own)?Props")}\\b`);
  return (held: Held) => name.test(held.type);
};

/** The types of the whole package. A file is parsed when somebody asks for one of its types. */
class Types {
  readonly #code = new Map<string, string>();
  readonly #parsed = new Map<string, Source>();
  /** Which file gives a type to the others. */
  readonly #shared = new Map<string, string>();

  constructor(root = repo) {
    for (const name of readdirSync(join(root, SRC), { recursive: true, encoding: "utf8" })) {
      if (!/\.tsx?$/.test(name) || /\.test\.|[\\/]test[\\/]/.test(name)) continue;
      const file = `${SRC}/${name.replaceAll("\\", "/")}`;
      const code = readFileSync(join(root, file), "utf8");
      this.#code.set(file, code);
      for (const [, type = ""] of code.matchAll(/^export (?:interface|type) (\w+)/gm))
        this.#shared.set(type, file);
    }
  }

  #source(file: string | undefined): Source | undefined {
    const code = file && this.#code.get(file);
    if (!file || !code) return undefined;
    const source = this.#parsed.get(file) ?? readTypes(file, code);
    this.#parsed.set(file, source);
    return source;
  }

  /** The source of a piece. What several pieces share says only its name, and not its folder. */
  of(item: Item): Source | undefined {
    const ends = new RegExp(`/${item.id}\\.tsx?$`);
    const file = item.kind === "lib" && [...this.#code.keys()].find((path) => ends.test(path));
    return this.#source(file || sourceOf(item));
  }

  /** The file with a type: one that a file has for itself comes before those of others. */
  #home(name: string, near: Source): Source | undefined {
    return near.types.has(name) ? near : this.#source(this.#shared.get(name));
  }

  /** The members of a type with those it takes from others, whose names its own come before. */
  members(name: string, near: Source, above: readonly string[] = []): Map<string, Found> {
    const home = this.#home(name, near);
    const shape = home?.types.get(name);
    const all = new Map<string, Found>();
    if (!home || !shape || above.includes(name)) return all;
    for (const { name: other, only, not } of shape.from) {
      for (const [key, member] of this.members(other, home, [...above, name])) {
        if ((!only || only.includes(key)) && !not?.includes(key)) all.set(key, member);
      }
    }
    const listed = shape.isRecord ? home.held.filter(isAbout(name)) : [];
    for (const key of listed.flatMap(({ words }) => [...words.keys()]))
      all.set(key, { member: { name: key, type: "string", comment: "" }, home, type: name });
    for (const member of shape.members) all.set(member.name, { member, home, type: name });
    return all;
  }
}

/** What a comment gives as the default, without the marks round it: `Default "Close"` and its like. */
function defaultIn(comment: string): string | undefined {
  const text = comment.replace(/\n\s*\* ?/g, " ");
  const [, given] = /\bDefault(?:s to)?:? (`[^`]+`|"[^"]+"|“[^”]+”)/.exec(text) ?? [];
  return given?.replace(/^`(.*)`$/, "$1");
}

/** Props that hold something else than words, though it is a text in quotes. */
const NO_WORDS = /^(?:timeZone|serverZone|currency|country|locale|allow|target|name|id)$/;
const NAMED_AS_WORDS = /(?:[lL]abel|[tT]ext|[mM]essage|[pP]laceholder|[tT]itle|[hH]int)$/;

/** Whether a prop on its own holds words: its name says so, or its default reads like them. */
function holdsWords({ name, type }: Member, english: string): boolean {
  if (NO_WORDS.test(name) || !/\bstring\b|\bReactNode\b/.test(type)) return false;
  // One of the values that the type names, such as `"surface"`, is for the code.
  if (!/\p{L}{2}/u.test(english) || type.includes(`"${english}"`)) return false;
  // "Default `labels.title`": the word is in the set.
  if (/^\w+\.\w+$/.test(english)) return false;
  return NAMED_AS_WORDS.test(name) || /^\p{Lu}|^\{\w+\} /u.test(english);
}

/**
 * What the code has for a member of a type: where the type that was asked for is named, else where the
 * one is that declares it. Else, for one of a set, anywhere in that file, and for a prop in a component
 * there that names no type others know: a chart's, whose rows are of any type. Two that differ say nothing.
 */
function heldBy(asked: string, near: Source, found: Found, isSet: boolean): string | undefined {
  const { name } = found.member;
  const isUnnamed = ({ type, areDefaults }: Held) =>
    areDefaults && !type.split(/\W+/).some((word) => found.home.exported.has(word));
  const holding = ({ held }: Source) => held.filter(({ words }) => words.has(name));
  const places = [
    holding(near).filter(isAbout(asked)),
    holding(found.home).filter(isAbout(found.type)),
    isSet ? holding(found.home) : holding(found.home).filter(isUnnamed),
  ];
  const said = new Set(
    places.find(({ length }) => length > 0)?.map(({ words }) => words.get(name)),
  );
  return said.size === 1 ? [...said][0] : undefined;
}

/** What a word is in English: as the code has it, or an example of what its function makes. */
function englishOf(asked: string, near: Source, found: Found, isSet: boolean) {
  const held = heldBy(asked, near, found, isSet);
  const isMade = held === undefined || /=>|`/.test(held);
  return (isMade && defaultIn(found.member.comment)?.replace(/^["“](.*)["”]$/, "$1")) || held;
}

function wordsOfType(name: string, near: Source, types: Types, isSet = false): Words {
  const words: Words = {};
  for (const [key, found] of types.members(name, near)) {
    const [set] = SETS.exec(found.member.type) ?? [];
    if (set && set !== name) {
      const inner = wordsOfType(set, found.home, types, true);
      if (Object.keys(inner).length > 0) words[key] = inner;
      continue;
    }
    const english = englishOf(name, near, found, isSet);
    if (english && (isSet ? /\p{L}{2}/u.test(english) : holdsWords(found.member, english)))
      words[key] = english;
  }
  return words;
}

/** Every piece that writes words of its own, with them. */
export function pieceWords(all: readonly Item[], root = repo): PieceWords[] {
  const types = new Types(root);
  return all.flatMap((item) => {
    const source = types.of(item);
    if (!source) return [];
    const words: Record<string, Words> = {};
    for (const name of source.exported) {
      // The words of a set stand under the prop that takes them, and those of OwnProps under Props.
      if (
        SETS.test(name) ||
        (source.exported.has(name.replace(/OwnProps$/, "Props")) && /OwnProps$/.test(name))
      )
        continue;
      if (!/(?:Props|Options|Settings)$/.test(name)) continue;
      const own = wordsOfType(name, source, types);
      if (Object.keys(own).length > 0) words[name] = own;
    }
    return Object.keys(words).length > 0 ? [{ id: item.id, title: item.title, words }] : [];
  });
}
