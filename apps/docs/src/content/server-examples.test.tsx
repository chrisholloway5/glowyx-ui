import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type ComponentType, createElement, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, expect, it, vi } from "vitest";

/**
 * In Next.js an example or a section without "use client" is a server component. What it hands to a
 * client component arrives changed: an element can be in a wrapper, and a client component is only a
 * reference. A piece that looks at its children has to find the same in them, or the browser draws
 * something else than the server did, and parts aren't known for what they are. A function doesn't
 * arrive at all: it stops the build.
 */
const LAZY = Symbol.for("react.lazy");
const examples = import.meta.glob<{ default: ComponentType }>("../examples/*.tsx");
const modules = import.meta.glob<Record<string, unknown>>([
  "../../../../packages/ui/src/{components,blocks}/**/*.tsx",
  "../blocks/**/*.tsx",
  "!**/*.test.tsx",
]);

/** Comments may stand above it, and may name it themselves. */
const isClientText = (text: string) =>
  text.replace(/^(?:\s|\/\/[^\n]*\n|\/\*(?:[^*]|\*(?!\/))*\*\/)*/, "").startsWith('"use client"');
const isClient = (path: string) =>
  isClientText(readFileSync(join(import.meta.dirname, path), "utf8"));

it("knows a client component by its first words, and not by a comment", () => {
  expect(isClientText('"use client";\nimport')).toBe(true);
  expect(isClientText('/* a * b */\n// c\n\n"use client";')).toBe(true);
  expect(isClientText('// Kept free of "use client".\nimport')).toBe(false);
  expect(isClientText('/* no "use client" */\nimport')).toBe(false);
  expect(isClientText(`${"/* a */\n".repeat(200)}import`)).toBe(false);
});

/** The pieces, and which of them are client components. */
const pieces = new Map<unknown, boolean>();
// All at once, and with time for it: this is the whole library, and other work may share the machine.
beforeAll(async () => {
  const loaded = Object.entries(modules).map(async ([path, load]) => {
    const client = isClient(path);
    // One that a server's file exports again stays a client component.
    for (const value of Object.values(await load())) {
      pieces.set(value, client || pieces.get(value) === true);
    }
  });
  await Promise.all(loaded);
}, 300_000);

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

/** Where a tree hands a function to the browser. `sent`: the browser gets this value. */
function functionsSent(node: unknown, at = "", sent = false): string[] {
  if (typeof node === "function") return sent && !pieces.get(node) ? [at] : [];
  if (Array.isArray(node)) return node.flatMap((one, i) => functionsSent(one, `${at}[${i}]`, sent));
  if (isValidElement<Record<string, unknown>>(node)) {
    const type = node.type as { name?: string; render?: (props: unknown, ref: null) => ReactNode };
    const draw = typeof type === "function" ? (type as (props: unknown) => ReactNode) : type.render;
    // What isn't a client component is drawn on the server, and what comes of it is sent.
    if (draw && !pieces.get(type)) return functionsSent(draw(node.props, null), at, sent);
    const name = typeof type === "string" ? type : (type.render ?? type).name;
    return Object.entries(node.props).flatMap(([key, value]) =>
      functionsSent(value, `${name}.${key}`, true),
    );
  }
  if (!node || Object.getPrototypeOf(node) !== Object.prototype) return [];
  return Object.entries(node).flatMap(([key, value]) => functionsSent(value, `${at}.${key}`, sent));
}

const templates = Object.keys(modules).filter((path) =>
  /^\.\.\/blocks\/([\w-]+)\/\1\.tsx$/.test(path),
);

it.each(
  [...Object.keys(examples), ...templates]
    .filter((path) => !isClient(path))
    .map((path) => [path.replace(/^.*\/|\.tsx$/g, ""), path] as const),
)("%s is the same from a server component", async (_, path) => {
  // It speaks of keys, since a list is made anew here.
  vi.spyOn(console, "error").mockImplementation(() => {});
  const file = await (examples[path] ?? modules[path])?.();
  const Example = Object.values(file ?? {}).find((value) => typeof value === "function") as (
    props: object,
  ) => ReactNode;
  let tree: ReactNode;
  let functions: string[] = [];
  /** Inside a component, since a server component may call useId. */
  const draw = (change: (node: ReactNode) => unknown) =>
    renderToStaticMarkup(
      createElement(() => {
        tree = Example({});
        functions = functionsSent(tree);
        return change(tree) as ReactNode;
      }),
    );
  expect(draw((node) => fromServer(node))).toBe(draw((node) => node));
  expect(functions, 'It hands on a function, so it has to begin with "use client"').toEqual([]);
});
