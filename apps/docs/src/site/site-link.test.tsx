import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { SiteLink } from "./site-link";

const src = join(import.meta.dirname, "..");
const files = readdirSync(src, { recursive: true, encoding: "utf8" })
  .map((path) => path.replaceAll("\\", "/"))
  .filter((path) => /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path));

// Any other would fetch parts of pages that the build leaves out (scripts/docs/remove-segments.ts).
it("is the only file that imports next/link, of the examples and the guides too", () => {
  // A guide shows such a line in its code, further down.
  const others = files.filter((path) => {
    const [head = ""] = readFileSync(join(src, path), "utf8").split(/^(?:export|const|function) /m);
    return /^import .*from "next\/link"/m.test(head);
  });
  expect(others).toEqual(["site/site-link.tsx"]);
});

it("fetches nothing before it is followed", () => {
  expect(SiteLink({ href: "/docs/" }).props).toMatchObject({ href: "/docs/", prefetch: false });
});
