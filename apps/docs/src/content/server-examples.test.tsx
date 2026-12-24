import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type ComponentType, createElement, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, expect, it, vi } from "vitest";

/**
 * In Next.js an example without "use client" is a server component. What it hands to a client component
 * arrives changed: an element can be in a wrapper, and a client component is only a reference. A piece
 * that looks at its children has to find the same in them, or the browser draws something else than the
 * server did, and parts aren't known for what they are.
 */
const LAZY = Symbol.for("react.lazy");
const examples = import.meta.glob<{ default: ComponentType }>("../examples/*.tsx");
const modules = import.meta.glob<Record<string, unknown>>([
  "../../../../packages/ui/src/{components,blocks}/**/*.tsx",
  "!**/*.test.tsx",
]);

const isClient = (path: string) =>
  /^\s*"use client"/.test(readFileSync(join(import.meta.dirname, path), "utf8"));

/** The pieces, and which of them are client components. */
const pieces = new Map<unknown, boolean>();
beforeAll(async () => {
  for (const [path, load] of Object.entries(modules)) {
    const client = isClient(path);
    for (const value of Object.values(await load())) pieces.set(value, client);
  }
});

const wait = (value: unknown) => ({
  $$typeof: LAZY,
  _payload: Promise.resolve(value),
  _init: () => value,
});

const references = new Map<unknown, unknown>();
function referenceTo(type: unknown) {
  if (!references.has(type)) references.set(type, wait(type));
  return references.get(type);
}

/** What a server makes of a tree, as a client component gets it. */
function fromServer(node: unknown, inClient = false): unknown {
  if (Array.isArray(node)) return node.map((one) => fromServer(one, inClient));
  if (!isValidElement<Record<string, unknown>>(node)) {
    const isPlain = node && Object.getPrototypeOf(node) === Object.prototype;
    if (!isPlain || "$$typeof" in (node as object)) return node;
    const entries = Object.entries(node as object);
    return Object.fromEntries(entries.map(([key, value]) => [key, fromServer(value, inClient)]));
  }
  const type = node.type as unknown;
  // One of the example's own is drawn on the server.
  if (typeof type === "function" && !pieces.has(type)) {
    return fromServer((type as (props: unknown) => ReactNode)(node.props), inClient);
  }
  const client = pieces.get(type) === true;
  const inside = client || (inClient && typeof type === "string");
  const props = Object.entries(node.props).map(([key, value]) => [key, fromServer(value, inside)]);
  if (node.key !== null) props.push(["key", node.key]);
  const element = createElement(
    (client ? referenceTo(type) : type) as string,
    Object.fromEntries(props),
  );
  return inClient ? wait(element) : element;
}

it.each(
  Object.keys(examples)
    .filter((path) => !isClient(path))
    .map((path) => [path.replace(/^.*\/|\.tsx$/g, ""), path] as const),
)("%s is the same from a server component", async (_, path) => {
  // It speaks of keys, since a list is made anew here.
  vi.spyOn(console, "error").mockImplementation(() => {});
  const Example = (await examples[path]?.())?.default as () => ReactNode;
  let tree: ReactNode;
  /** Inside a component, since a server component may call useId. */
  const draw = (change: (node: ReactNode) => unknown) =>
    renderToStaticMarkup(
      createElement(() => {
        tree = Example();
        return change(tree) as ReactNode;
      }),
    );
  expect(draw((node) => fromServer(node))).toBe(draw((node) => node));
});
