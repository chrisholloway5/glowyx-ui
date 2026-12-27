import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  formFiles,
  sendsToAction,
  sendsWithFetch,
} from "../../apps/docs/src/content/form-files.ts";
import { readSnippet } from "../../apps/docs/src/content/recipes.ts";
import { repo } from "../items/load.ts";
import { filesOfApp, reworded } from "./check-forms.ts";

describe("Trying the guide to forms", () => {
  it("takes every file of the guide", () => {
    const files = readdirSync(join(repo, "apps", "docs", "src", "snippets"));
    expect(files.filter((file) => file.startsWith("forms-")).sort()).toEqual(
      Object.keys(formFiles).sort(),
    );
  });

  it("puts them where the guide says, as they are printed", () => {
    const app = filesOfApp();
    for (const [file, path] of Object.entries(formFiles)) {
      expect(app[path]).toBe(`${readSnippet(file)}\n`);
    }
  });

  it("changes the two lines for fetch, and no other", () => {
    const app = filesOfApp();
    const [before, after] = ["booking-form", "booking-fetch-form"].map((name) =>
      app[`components/${name}.tsx`]?.split("\n"),
    );
    const changed = after?.filter((line, i) => line !== before?.[i]) ?? [];
    expect(changed).toHaveLength(2);
    expect(changed.join("\n")).toContain(sendsWithFetch.import);
    expect(changed.join("\n")).toContain(sendsWithFetch.use);
    expect(() => reworded("nothing", sendsToAction, sendsWithFetch)).toThrow(sendsToAction.import);
  });

  it("finds a file for every import of its own", () => {
    const app = filesOfApp();
    const paths = Object.keys(app).map((path) => path.replace(/\.tsx?$/, ""));
    const own = Object.values(app).flatMap((code) =>
      [...code.matchAll(/from "@\/([^"]+)"/g)].map(([, path = ""]) => path),
    );
    expect(own.length).toBeGreaterThan(5);
    expect(own.filter((path) => !paths.includes(path))).toEqual([]);
  });
});
