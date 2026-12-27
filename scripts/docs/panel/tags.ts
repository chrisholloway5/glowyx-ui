/** Reads a scene: which parts stand in it once, and what it says to them. */
import { field, list, literalOf, type Node, nameOf, parse, type Tree, walk } from "./tree.ts";

export interface Tag {
  part: string;
  /** The whole element, and its opening tag. */
  element: Node;
  opening: Node;
  attributes: readonly Attribute[];
  /** The words between its tags, when it has nothing else in it. */
  text?: string;
}

export interface Attribute {
  prop: string;
  node: Node;
  /** What it says, when that is written out. */
  literal?: { value: unknown };
}

export interface Scene {
  /** The example's key, "usage" or "playground". */
  key: string;
  code: string;
  tree: Tree;
  /** The function that draws it, and where its code starts. A scene of JSX alone has no name. */
  component?: string;
  body: Node;
  /** What the scene takes from glowyx-ui, as it is called there. */
  names: readonly string[];
  tags: ReadonlyMap<string, Tag>;
}

/** What is drawn once for each item of a list. */
const EACH = new Set(["map", "flatMap", "from"]);

const isFunction = ({ type }: Node) => /^(?:Arrow)?Function(?:Expression|Declaration)$/.test(type);

/** The functions at the top of the file, by name. */
function topFunctions(program: Node): Map<string, Node> {
  const found = new Map<string, Node>();
  for (const statement of list(program, "body")) {
    const node = field(statement, "declaration") ?? statement;
    if (node.type === "FunctionDeclaration") {
      const name = nameOf(field(node, "id"));
      if (name) found.set(name, node);
    }
    for (const each of list(node, "declarations")) {
      const name = nameOf(field(each, "id"));
      const init = field(each, "init");
      if (name && init && isFunction(init)) found.set(name, init);
    }
  }
  return found;
}

/** Whether a tag may be drawn more than once, or never, for all that its own function says. */
function isRepeated(above: readonly Node[]): boolean {
  return above.some((node, index) => {
    if (!isFunction(node)) return false;
    const call = above[index - 1];
    if (call?.type === "CallExpression") {
      const callee = field(call, "callee");
      return EACH.has(nameOf(field(callee, "property")) ?? "");
    }
    // A function between the tags or in a prop, which draws an item: {(tag) => <Badge>{tag}</Badge>}.
    return call?.type === "JSXExpressionContainer";
  });
}

/** The words of an element as React gets them, when it holds nothing else. */
function wordsIn(element: Node): string | undefined {
  const inside = list(element, "children");
  const texts = inside.map((child) => {
    if (child.type === "JSXText") return String(child.value);
    const literal = child.type === "JSXExpressionContainer" ? literalOf(child) : undefined;
    return typeof literal?.value === "string" && inside.length === 1 ? literal.value : undefined;
  });
  if (texts.length === 0 || texts.some((text) => text === undefined)) return undefined;
  const lines = texts.join("").split(/\r?\n/);
  const words = lines
    .map((line, index) => {
      const start = index > 0 ? line.trimStart() : line;
      return index < lines.length - 1 ? start.trimEnd() : start;
    })
    .filter(Boolean)
    .join(" ");
  return words.trim() === "" ? undefined : words;
}

/** Whether an import is from the library: from its main entry, or a piece with a path of its own. */
export const isOurs = (source: Node | undefined): boolean =>
  /^glowyx-ui(?:\/|$)/.test(String(source?.value));

/** The names a file takes from glowyx-ui. One that it calls otherwise has no controls. */
function namesOf(program: Node): string[] {
  return list(program, "body").flatMap((node) =>
    node.type === "ImportDeclaration" && isOurs(field(node, "source"))
      ? list(node, "specifiers").flatMap((each) => {
          const name = nameOf(field(each, "imported"));
          return name && name === nameOf(field(each, "local")) && node.importKind !== "type"
            ? [name]
            : [];
        })
      : [],
  );
}

/** The scene in some code, or `undefined` when nothing in it can be drawn without props. */
export function readScene(key: string, code: string): Scene | undefined {
  const tree = parse(code, `${key}.tsx`);
  const { program } = tree;
  const functions = topFunctions(program);
  const statements = list(program, "body");
  const last = statements.at(-1);
  const exported =
    statements.find(({ type }) => type === "ExportDefaultDeclaration") ??
    statements.filter(({ type }) => type === "ExportNamedDeclaration").at(-1);
  const declared = field(exported, "declaration");
  const component =
    nameOf(field(declared, "id")) ?? nameOf(field(list(declared, "declarations")[0], "id"));
  const own = component === undefined ? undefined : functions.get(component);
  let body: Node;
  if (own && exported) {
    if (list(own, "params").length > 0) return undefined;
    body = exported;
  } else if (last?.type === "ExpressionStatement") {
    const drawn = field(last, "expression");
    if (drawn?.type !== "JSXElement" && drawn?.type !== "JSXFragment") return undefined;
    body = last;
  } else return undefined;

  const all = new Map<string, { node: Node; above: readonly Node[] }[]>();
  walk(program, (node, above) => {
    if (node.type !== "JSXElement") return;
    const name = nameOf(field(field(node, "openingElement"), "name"));
    if (name) all.set(name, [...(all.get(name) ?? []), { node, above }]);
  });
  /** Whether a name's one tag is drawn once: the function that holds it has to be, too. */
  const standsOnce = (name: string, seen: readonly string[] = []): boolean => {
    const [first, second] = all.get(name) ?? [];
    if (!first || second || seen.includes(name) || isRepeated(first.above)) return false;
    const holder = [...functions].find(([, node]) => first.above.includes(node));
    if (!holder) return first.above.includes(body);
    return holder[1] === own || standsOnce(holder[0], [...seen, name]);
  };

  const names = namesOf(program);
  const tags = new Map<string, Tag>();
  for (const part of names) {
    const element = all.get(part)?.[0]?.node;
    const opening = field(element, "openingElement");
    if (!element || !opening || !standsOnce(part)) continue;
    const attributes = list(opening, "attributes");
    // What a spread brings can't be read here.
    if (attributes.some(({ type }) => type !== "JSXAttribute")) continue;
    const text = wordsIn(element);
    tags.set(part, {
      part,
      element,
      opening,
      attributes: attributes.map((node) => {
        const value = field(node, "value");
        const literal = value ? literalOf(value) : { value: true };
        const name = field(node, "name");
        return { prop: code.slice(name?.start, name?.end), node, ...(literal && { literal }) };
      }),
      ...(text !== undefined && { text }),
    });
  }
  return { key, code, tree, ...(own && component && { component }), body, names, tags };
}
