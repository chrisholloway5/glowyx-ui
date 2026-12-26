import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, posix } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadLibrary } from "../items/library.ts";
import { readModule } from "../items/modules.ts";
import { past } from "./past.ts";
import { changesSince, isOfTheSite, isOwn, isWords, SHARED, touched } from "./touched.ts";

const repo = join(import.meta.dirname, "..", "..");
const files = execFileSync("git", ["ls-files", "-z"], {
  cwd: repo,
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
})
  .split("\0")
  .filter(Boolean);

const library = await loadLibrary();
const only = (...paths: string[]) => touched(paths, library).only;

const ui = "packages/ui/src/components/ui";
const docs = "apps/docs/src";

describe("what a pull request touches", () => {
  const all = { pieces: true, site: true, only: "all" };
  const site = ["apps/docs/src/app/page.tsx", "scripts/docs/build.ts"];
  const words = ["wiki/Home.md", "docs/releasing.md", "SECURITY.md", ".changeset/card.md"];

  it("is the site, or only words, when every file is", () => {
    const none = { pieces: false, only: [], templates: [], because: [] };
    expect(touched(words, library)).toEqual({ ...none, site: false });
    expect(touched(site, library)).toEqual({ ...none, site: true });
    expect(touched([...words, ...site], library)).toEqual({ ...none, site: true });
    expect(touched([...words, ...site, "package.json"], library)).toMatchObject(all);
  });

  it.each([
    // The browser tests run the example of both READMEs.
    "README.md",
    "package-lock.json",
    "packages/ui/package.json",
    "playwright.config.ts",
    ".github/workflows/ci.yml",
    ".changeset/config.json",
    "scripts/repo/touched.ts",
    "scripts/package/copy-css.ts",
    // What pieces share, and no entry names.
    "packages/ui/src/styles/build.css",
    "packages/ui/src/tokens/sidebar.json",
    "packages/ui/src/themes/preset-gray.css",
    "packages/ui/test/a11y.ts",
    "packages/ui/e2e/support.ts",
    "packages/ui/e2e/fixture/button.tsx",
    "packages/ui/e2e/items/page.ts",
    "packages/ui/e2e/items/preset-shapes.fixture.tsx",
    "packages/ui/e2e/pieces/checks.ts",
    "packages/ui/icons/parts/arrow-head.json",
    "apps/docs/src/content/item.ts",
    "apps/docs/src/content/shared/parts.ts",
    "apps/docs/src/fonts/archivo.woff2",
    // A test that belongs to no piece.
    "packages/ui/src/components/icons/state-icon-names.test.tsx",
    "somewhere/new.ts",
  ])("is everything when it is %s", (path) => {
    expect(touched(["packages/ui/src/components/ui/card.tsx", path], library)).toMatchObject({
      ...all,
      because: [path],
    });
  });

  // The tests' helpers stand beside the pieces' own files, and one may have the name of a piece some day.
  it.each([
    "packages/ui/e2e/items/card.ts",
    "packages/ui/test/card.ts",
    "packages/ui/src/themes/card.css",
  ])("doesn't take %s for a piece's own file, whatever its name", (path) =>
    expect(isOwn(path)).toBe(false),
  );

  it("is everything when nobody knows", () => {
    expect(touched([], library)).toMatchObject(all);
  });

  it("is a drawing of the icon set without any piece, and the whole library with it", () => {
    expect(touched(["packages/ui/icons/alarm.json"], library)).toEqual({
      ...{ pieces: true, site: true, only: [], templates: [], because: [] },
    });
  });

  it("names nothing that is gone", () => {
    for (const place of SHARED)
      expect(
        files.some((file) => file.startsWith(place)),
        place,
      ).toBe(true);
  });
});

describe("the pieces that a pull request touches", () => {
  it.each([
    `${ui}/truncate.tsx`,
    `${ui}/truncate.test.tsx`,
    "packages/ui/e2e/items/truncate.spec.ts",
    "packages/ui/e2e/items/truncate.fixture.tsx",
    `${docs}/content/items/truncate.ts`,
    `${docs}/examples/truncate-basic.tsx`,
    `${docs}/variants/truncate.tsx`,
  ])("are the one whose own file it is: %s", (path) => {
    expect(only(path)).toContain("truncate");
    expect(only(path).length).toBeLessThan(100);
  });

  it("are a section, for each file of its folder", () => {
    expect(only(`${docs}/blocks/analytics-dashboard/analytics-dashboard-data.ts`)).toEqual([
      "analytics-dashboard",
    ]);
  });

  it("are few for a test of what all others use, and all others for its source", () => {
    expect(only(`${ui}/button.test.tsx`)).toEqual(["button"]);
    expect(only("packages/ui/src/hooks/use-part.test.tsx")).toEqual(["use-part"]);
    expect(only("packages/ui/src/hooks/use-part.ts").length).toBeGreaterThan(300);
  });

  it("are those that use it too, through other files and in an example alone", () => {
    const icon = only("packages/ui/src/components/icons/play-pause-icon.tsx");
    expect(icon).toEqual(
      expect.arrayContaining(["play-pause-icon", "audio-player", "chart-player"]),
    );
    expect(icon).not.toContain("button");
    // From a helper of the charts' maths to every chart that draws an axis with it.
    expect(only("packages/ui/src/lib/chart-axis-math.ts")).toEqual(
      expect.arrayContaining(["chart-axis-math", "bar-chart", "line-chart"]),
    );
  });

  it("are whoever may have had it, for an example that no entry names", () => {
    // It is Button's, or Button Group's.
    expect(only(`${docs}/examples/button-group-old.tsx`)).toEqual(
      expect.arrayContaining(["button", "button-group"]),
    );
    expect(only(`${docs}/examples/nobodys-example.tsx`)).toEqual([]);
  });

  it("are none for a piece that left with all its files", () => {
    expect(only(`${ui}/left.tsx`, `${docs}/content/items/left.ts`)).toEqual([]);
  });
});

/** Pull requests and merges of the past, with the files that they changed. */
describe("the past", () => {
  it.each(past)("$commit $what", ({ paths, written, pieces, without }) => {
    const { only: found } = touched(paths, library, new Set(written));
    if (pieces === "all" || found === "all") return expect(found).toBe(pieces);
    if (!without) return expect([...found].sort()).toEqual(pieces);
    expect(found).toEqual(expect.arrayContaining(pieces));
    expect(found.filter((id) => without.includes(id))).toEqual([]);
  });
});

describe("what changed since another commit", () => {
  let root = "";
  const git = (...args: string[]) => {
    const who = ["-c", "user.name=test", "-c", "user.email=test@example.com"];
    execFileSync("git", [...who, ...args], { cwd: root, stdio: "ignore" });
  };
  const write = (path: string, text: string) => {
    mkdirSync(join(root, dirname(path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  const commit = () => {
    git("add", "-A");
    git("commit", "--no-gpg-sign", "-m", "Change something");
  };
  const long = "export const something = 'long enough to be known again';\n".repeat(20);
  const page = (count: number, words: string) =>
    `# ${words}\n\nIt has <!-- sync:components -->${count} components<!-- /sync:components -->.\n`;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "glowyx-touched-"));
    git("init");
    write(`${ui}/old.tsx`, long);
    write(`${ui}/left.tsx`, "export {};\n");
    write("packages/ui/src/lib/ids.ts", "export {};\n");
    write("README.md", page(3, "A library"));
    write("packages/ui/src/index.ts", "export {};\n");
    write("packages/ui/package.json", '{ "version": "1.0.0", "exports": {} }');
    commit();
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  // With git's search for renames, which is on by itself, the old name would be missing.
  it("has a moved file under both its names, and one that is gone", () => {
    git("config", "diff.renames", "true");
    git("mv", `${ui}/old.tsx`, "packages/ui/src/lib/new.tsx");
    git("rm", `${ui}/left.tsx`);
    commit();
    expect(changesSince("HEAD^1", root)).toEqual({
      paths: [`${ui}/left.tsx`, `${ui}/old.tsx`, "packages/ui/src/lib/new.tsx"],
      written: new Set(),
    });
  });

  it("knows the files in which only what sync writes is another", () => {
    write("README.md", page(4, "A library"));
    write("packages/ui/src/index.ts", "export const one = 1;\n");
    write("packages/ui/package.json", '{ "version": "1.0.0", "exports": { "./one": "./one.js" } }');
    write("registry.json", '{ "items": [] }');
    commit();
    const { paths, written } = changesSince("HEAD^1", root);
    // Nobody had a registry before.
    expect([...written]).toEqual(paths.filter((path) => path !== "registry.json"));
    expect(touched([...written, `${ui}/truncate.tsx`], library, written).because).toEqual([]);
  });

  it("counts them all the same when a person changed a word there", () => {
    write("README.md", page(4, "Another library"));
    write("packages/ui/package.json", '{ "version": "1.0.1", "exports": {} }');
    commit();
    const { paths, written } = changesSince("HEAD^1", root);
    expect(written.size).toBe(0);
    expect(touched(paths, library, written).only).toBe("all");
  });
});

/** What a job leaves unseen that it would have read. */
describe("the jobs that are left out", () => {
  const isFile = (file: string) =>
    existsSync(join(repo, file)) && statSync(join(repo, file)).isFile();

  /** The file that a relative import leads to. A package's name leads to none. */
  const target = (from: string, name: string) => {
    if (!name.startsWith(".")) return undefined;
    const path = posix.normalize(posix.join(dirname(from), name));
    const ends = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];
    return ends.map((end) => path + end).find(isFile);
  };

  /** Paths that a text names, also piece by piece, as in join("apps", "docs", "src"). */
  const named = (text: string) =>
    Array.from(text.replace(/["'], ["']/g, "/").matchAll(/["'`]([\w./*@-]+)/g), ([, path = ""]) =>
      path.replace(/^(?:\.\.?\/)+/, "").replace(/\*.*$/, ""),
    );

  /** A line for each of these files, and of those they import, that names what `isUnseen`. */
  function readers(first: RegExp, isUnseen: (path: string) => boolean): string[] {
    const own = files.filter((file) => first.test(file) && /\.(?:tsx?|css)$/.test(file));
    const reached = new Set(own);
    const lines = new Set<string>();
    for (const file of reached) {
      const text = readFileSync(join(repo, file), "utf8");
      const imports = file.endsWith(".css")
        ? []
        : readModule(file, text).imports.flatMap(({ from }) => target(file, from) ?? []);
      for (const path of imports) reached.add(path);
      for (const path of [...imports, ...named(text)]) {
        // A folder above some that are on the list says nothing yet.
        if (!isUnseen(path) || SHARED.some((place) => place.startsWith(path))) continue;
        const folder = `${path.replace(/\/$/, "")}/`;
        if (files.some((each) => each === path || each.startsWith(folder)))
          lines.add(`${file} reads ${path}`);
      }
    }
    expect(own.length).toBeGreaterThan(500);
    return [...lines];
  }

  // The scripts' own tests always run.
  it("read nothing of the site but what is on the list", () => {
    // They load every entry, example, block and table of variants by its folder, so nobody imports those by name.
    // The checks of the whole templates run with the site's.
    const first =
      /^packages\/ui\/(?!e2e\/templates\/)|^(?:scripts\/(?:icons|package|registry)|apps\/docs\/src\/(?:content\/items|examples|blocks|variants))\/(?!.*\.test\.tsx?$)/;
    expect(readers(first, (path) => isOfTheSite(path) || isWords(path))).toEqual([]);
  });

  it("read none of the words", () => {
    expect(readers(/^(?:apps|scripts)\/docs\/(?!.*\.test\.tsx?$)/, isWords)).toEqual([]);
    const note = (path: string) => /^\.changeset(?:\/|$)/.test(path);
    const first =
      /^packages\/ui\/|^(?:apps\/docs|scripts\/(?:docs|icons|package|registry))\/(?!.*\.test\.)/;
    expect(readers(first, note)).toEqual([]);
  });

  it("check pieces that are made of no drawing of the icon set", () => {
    const first =
      /^packages\/ui\/(?:src|e2e|test)\/|^apps\/docs\/src\/(?:content\/items|examples|blocks|variants)\//;
    const drawn = (path: string) => /^(?:packages\/ui|scripts)\/icons(?:\/|$)/.test(path);
    expect(readers(first, drawn)).toEqual([]);
  });
});
