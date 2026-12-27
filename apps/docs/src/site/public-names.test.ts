import { expect, it, vi } from "vitest";
import { sourcesOf } from "../../../../scripts/items/library.ts";
import { items } from "../lists/items.ts";
import { pieceWith } from "./public-names";
import { drawnIn } from "./template-files";

// The registry is only there once the site has been built. Its files are the sources.
const library = await vi.hoisted(async () =>
  (await import("../../../../scripts/items/library.ts")).loadLibrary(),
);
vi.mock("./registry-item", () => ({
  hasItem: (id: string) => sourcesOf(library, id).length > 0,
  readItem: (id: string) => ({
    files: sourcesOf(library, id).map((path) => ({ content: library.read(path) })),
  }),
}));

it.each([
  ["Button", "button"],
  ["buttonVariants", "button"],
  ["useCopy", "use-copy"],
  // A generator.
  ["listOccurrences", "recurrence"],
])("finds the piece that exports %s", (name, id) => {
  expect(pieceWith(name).id).toBe(id);
});

it("knows the piece of every name that a template imports", () => {
  for (const { id } of items.filter(({ kind }) => kind === "template")) {
    expect(drawnIn(id).length, id).toBeGreaterThan(0);
  }
});
