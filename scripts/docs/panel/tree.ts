/** What Vite's parser makes of a TSX file, as far as the panels ask. */
import { parseSync } from "vite";

/** A node of the tree. Places are counted in characters from the start of the file. */
export interface Node {
  type: string;
  start: number;
  end: number;
  [field: string]: unknown;
}

export interface Tree {
  program: Node;
  comments: readonly { start: number; end: number }[];
}

export function parse(code: string, name = "scene.tsx"): Tree {
  const { program, comments, errors } = parseSync(name, code);
  const [error] = errors;
  if (error) throw new Error(`${name}: ${error.message}`);
  return { program: program as unknown as Node, comments };
}

const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && "type" in value && "start" in value;

/** The nodes right under a node, in the order of the file's fields. */
export const childrenOf = (node: Node): Node[] =>
  Object.values(node).flatMap((value) =>
    Array.isArray(value) ? value.filter(isNode) : isNode(value) ? [value] : [],
  );

/** Every node, each with those it stands in, the nearest last. */
export function walk(
  node: Node,
  visit: (node: Node, above: readonly Node[]) => void,
  above: readonly Node[] = [],
): void {
  visit(node, above);
  const next = [...above, node];
  for (const child of childrenOf(node)) walk(child, visit, next);
}

/** One node that a field holds. */
export function field(node: Node | undefined, name: string): Node | undefined {
  const value = node?.[name];
  return isNode(value) ? value : undefined;
}

export const list = (node: Node | undefined, name: string): Node[] => {
  const value = node?.[name];
  return Array.isArray(value) ? value.filter(isNode) : [];
};

export const nameOf = (node: Node | undefined): string | undefined =>
  typeof node?.name === "string" ? node.name : undefined;

/** The value that code holds when it is written out: a text, a number, true, or a list of those. */
export function literalOf(node: Node | undefined): { value: unknown } | undefined {
  if (!node) return undefined;
  if (node.type === "JSXExpressionContainer") return literalOf(field(node, "expression"));
  if (node.type === "Literal") {
    const { value } = node;
    return ["string", "number", "boolean"].includes(typeof value) ? { value } : undefined;
  }
  if (node.type === "UnaryExpression" && node.operator === "-") {
    const inner = literalOf(field(node, "argument"));
    return typeof inner?.value === "number" ? { value: -inner.value } : undefined;
  }
  if (node.type === "ArrayExpression") {
    const items = (node.elements as (Node | null)[]).map((item) => literalOf(item ?? undefined));
    return items.every((item) => item !== undefined)
      ? { value: items.map((item) => item.value) }
      : undefined;
  }
  return undefined;
}
