import { expect, it } from "vitest";
import { type Schema, schemaProblems } from "./listed.ts";

/** A schema that wants a target for each file, and says so as shadcn's do. */
const targets = (
  filesOf: (value: never) => { path: PropertyKey[]; target?: string }[],
): Schema => ({
  safeParse(value) {
    const issues = filesOf(value as never)
      .filter(({ target }) => target === undefined)
      .map(({ path }) => ({ path, message: "expected string" }));
    return issues.length > 0 ? { error: { issues } } : {};
  },
});
type Item = { name: string; target?: string };
const schemas = {
  registrySchema: targets(({ items }: { items: Item[] }) =>
    items.map(({ target }, i) => ({ path: ["items", i, "files", 0, "target"], target })),
  ),
  registryItemSchema: targets(({ target }: Item) => [{ path: ["files", 0, "target"], target }]),
};
const good = { name: "good", target: "~/styles/good.css" };
const bad = { name: "bad" };

it("says nothing about a list that shadcn takes", () => {
  expect(schemaProblems({ items: [good] }, () => good, schemas)).toEqual([]);
});

it("names the item of the list that shadcn refuses, not its number", () => {
  expect(schemaProblems({ items: [good, bad] }, () => good, schemas)).toEqual([
    "r/registry.json: bad: files.0.target: expected string",
  ]);
});

it("names an item that shadcn refuses by itself", () => {
  const serve = (name: string) => (name === "bad" ? bad : good);
  const items = [good, { ...bad, target: "~/styles/bad.css" }];
  expect(schemaProblems({ items }, serve, schemas)).toEqual([
    "r/bad.json: files.0.target: expected string",
  ]);
});

it("passes on what is wrong with the list itself", () => {
  const nameless: Schema = {
    safeParse: () => ({ error: { issues: [{ path: ["name"], message: "expected string" }] } }),
  };
  const all = { ...schemas, registrySchema: nameless };
  expect(schemaProblems({ items: [good] }, () => good, all)).toEqual([
    "r/registry.json: name: expected string",
  ]);
});
