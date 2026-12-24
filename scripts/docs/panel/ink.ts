/**
 * Colours TSX as shiki does with the site's colours, without shiki: the parser knows already what each
 * word is, and a page has thousands of lines to colour in a second or two. ink.test.ts compares the two.
 */
import type { Ink, Runs } from "../../../apps/docs/src/site/code/runs.ts";
import { field, list, type Node, nameOf, parse, type Tree, walk } from "./tree.ts";

const KEYWORDS = new Set(
  `abstract as async await break case catch class const continue debugger declare default delete do else
  enum export extends finally for from function get if implements import in infer instanceof interface is
  keyof let namespace new of private protected public readonly return satisfies set static switch throw
  try type typeof var void while yield`.split(/\s+/),
);
const CONSTANTS = new Set(["true", "false", "null", "undefined", "this", "super"]);
/** Between the names and the texts: words, operators, and the rest one by one. */
const TOKEN =
  /\s+|[A-Za-z_$][\w$]*|\?\.|\.\.\.|=>|\?:|[!=]==?|\?\?=?|\|\|=?|&&=?|[-+*/%<>|&^]=?|[=!~?:]|,|./gsu;
const OPERATOR = /^(?:\.\.\.|=>|\?:|[!=]==?|\?\?=?|\|\|=?|&&=?|[-+*/%<>|&^]=?|[=!~?:])$/;

const isFunction = (node: Node | undefined) =>
  node?.type === "ArrowFunctionExpression" || node?.type === "FunctionExpression";

/** The ink of every character, `undefined` where only the text itself can tell. */
function inksOf(code: string, { program, comments }: Tree): (Ink | undefined)[] {
  const inks: (Ink | undefined)[] = new Array(code.length).fill(undefined);
  const paint = (from: { start: number; end: number } | undefined, ink: Ink) => {
    if (from) inks.fill(ink, from.start, from.end);
  };
  const constant = (pattern: Node | undefined) => {
    if (!pattern) return;
    if (pattern.type === "Identifier") {
      paint({ start: pattern.start, end: pattern.start + (nameOf(pattern)?.length ?? 0) }, "c");
    } else if (pattern.type === "Property") {
      constant(field(pattern, "value"));
    } else {
      for (const each of [...list(pattern, "properties"), ...list(pattern, "elements")])
        constant(each);
    }
  };
  const tagName = (name: Node | undefined) => {
    if (!name) return;
    const first = code[name.start] ?? "";
    paint(name, name.type === "JSXMemberExpression" || first !== first.toLowerCase() ? "c" : "s");
  };
  walk(program, (node) => {
    switch (node.type) {
      case "Identifier": {
        // Its type, when it has one, is inside its range.
        const name = nameOf(node) ?? "";
        const from = { start: node.start, end: node.start + name.length };
        if (inks[node.start] === undefined) paint(from, CONSTANTS.has(name) ? "c" : "f");
        break;
      }
      case "Literal":
        paint(node, typeof node.value === "string" || node.regex ? "s" : "c");
        break;
      case "TemplateLiteral":
        for (const part of list(node, "quasis")) paint(part, "s");
        for (const at of [node.start, node.end - 1]) paint({ start: at, end: at + 1 }, "s");
        for (const { start, end } of list(node, "expressions")) {
          const open = code.lastIndexOf("${", start);
          paint({ start: open, end: open + 2 }, "k");
          const close = code.indexOf("}", end);
          paint({ start: close, end: close + 1 }, "k");
        }
        break;
      case "JSXText":
        paint(node, "f");
        break;
      case "JSXAttribute":
        paint(field(node, "name"), "f");
        break;
      case "JSXOpeningElement":
      case "JSXClosingElement": {
        tagName(field(node, "name"));
        const { start, end } = node;
        for (const at of [start, end - 1]) paint({ start: at, end: at + 1 }, "f");
        if (code[start + 1] === "/") paint({ start: start + 1, end: start + 2 }, "f");
        if (code[end - 2] === "/") paint({ start: end - 2, end: end - 1 }, "f");
        break;
      }
      case "JSXOpeningFragment":
      case "JSXClosingFragment":
        paint(node, "f");
        break;
      case "TSTypeParameterDeclaration":
      case "TSTypeParameterInstantiation":
        for (const at of [node.start, node.end - 1]) paint({ start: at, end: at + 1 }, "f");
        break;
      case "MemberExpression": {
        const object = field(node, "object");
        if (object?.type === "Identifier") paint(object, "c");
        break;
      }
      case "VariableDeclaration":
        if (node.kind !== "const") break;
        for (const each of list(node, "declarations"))
          if (!isFunction(field(each, "init"))) constant(field(each, "id"));
        break;
      case "TSNumberKeyword":
      case "TSStringKeyword":
      case "TSBooleanKeyword":
      case "TSVoidKeyword":
      case "TSUnknownKeyword":
      case "TSNeverKeyword":
      case "TSAnyKeyword":
      case "TSNullKeyword":
      case "TSUndefinedKeyword":
        paint(node, "c");
        break;
    }
  });
  for (const comment of comments) paint(comment, "m");
  return inks;
}

/** Coloured TSX. A space goes with the run before it. */
export function inkTsx(code: string, tree = parse(code)): Runs {
  const inks = inksOf(code, tree);
  const runs: [Ink, string][] = [];
  const add = (ink: Ink, text: string) => {
    const last = runs.at(-1);
    if (last && (last[0] === ink || /^\s+$/.test(text))) last[1] += text;
    else runs.push([ink, text]);
  };
  let at = 0;
  while (at < code.length) {
    const ink = inks[at];
    let end = at + 1;
    while (end < code.length && inks[end] === ink) end += 1;
    const text = code.slice(at, end);
    if (ink) add(ink, text);
    else
      for (const [token] of text.matchAll(TOKEN)) {
        const word = /^[A-Za-z]/.test(token);
        if (token === ",") add("p", token);
        else if (word && CONSTANTS.has(token)) add("c", token);
        else add((word ? KEYWORDS.has(token) : OPERATOR.test(token)) ? "k" : "f", token);
      }
    at = end;
  }
  return runs;
}
