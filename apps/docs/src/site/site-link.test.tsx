import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { SiteLink } from "./site-link";

const src = join(import.meta.dirname, "..");
const files = ["app", "site"].flatMap((folder) =>
  readdirSync(join(src, folder), { recursive: true, encoding: "utf8" })
    .map((path) => `${folder}/${path.replaceAll("\\", "/")}`)
    .filter((path) => /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path)),
);

it("is the only file of the site that imports next/link", () => {
  const others = files.filter((path) =>
    /from "next\/link"/.test(readFileSync(join(src, path), "utf8")),
  );
  expect(others).toEqual(["site/site-link.tsx"]);
});

it("fetches nothing before it is followed", () => {
  expect(SiteLink({ href: "/docs/" }).props).toMatchObject({ href: "/docs/", prefetch: false });
});
