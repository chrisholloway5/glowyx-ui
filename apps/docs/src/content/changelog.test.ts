import { readdirSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { items } from "../lists/items.ts";
import {
  type Block,
  blocksOf,
  changesIn,
  type Inline,
  inline,
  inWords,
  isLater,
  releases,
  releasesIn,
} from "./changelog.ts";
import { ownAddress } from "./changelog-links.ts";
import { atomFeed, changelogMarkdown } from "./changelog-text.ts";
import { allPages } from "./pages.ts";
import { readRepo, repoRoot } from "./repo.ts";

afterEach(() => vi.unstubAllEnvs());

const days = { "0.2.0": "2027-02-03", "0.1.0": "2027-01-02" };
const small = `# glowyx-ui

## 0.2.0

A few words, with \`npm\`.

\`\`\`bash
npm install glowyx-ui@latest
\`\`\`

### New

- **Theme**: a file.

#### Forms and inputs

- **Input**: a field.
- **Select**: a list,
  in two lines.

  With a second paragraph.
  - And a list in it.

## 0.1.0

The first.
`;

/** Every address in a text. */
const linksOf = (blocks: readonly Block[]): string[] => {
  const ofWords = (words: readonly Inline[]): string[] =>
    words.flatMap((word) => {
      if (typeof word === "string" || "code" in word) return [];
      return "strong" in word ? ofWords(word.strong) : [word.href, ...ofWords(word.words)];
    });
  return blocks.flatMap((block) => {
    if (block.kind === "code") return [];
    return block.kind === "text" ? ofWords(block.words) : block.items.flatMap(linksOf);
  });
};

describe("reading the changelog", () => {
  it("finds the versions, their parts and the groups in them", () => {
    const [newest, first] = releasesIn(small, days);
    expect(newest).toMatchObject({
      version: "0.2.0",
      day: "2027-02-03",
      path: "/changelog/0-2-0/",
    });
    expect(newest?.opening).toEqual([
      { kind: "text", words: ["A few words, with ", { code: "npm" }, "."] },
      { kind: "code", lang: "bash", code: "npm install glowyx-ui@latest" },
    ]);
    const [part] = newest?.parts ?? [];
    expect(part).toMatchObject({
      id: "new",
      title: "New",
      groups: [{ id: "new-forms-and-inputs" }],
    });
    expect(part && changesIn(part)).toBe(3);
    expect(part?.groups[0]?.blocks).toEqual([
      {
        kind: "list",
        items: [
          [{ kind: "text", words: [{ strong: ["Input"] }, ": a field."] }],
          [
            { kind: "text", words: [{ strong: ["Select"] }, ": a list, in two lines."] },
            { kind: "text", words: ["With a second paragraph."] },
            { kind: "list", items: [[{ kind: "text", words: ["And a list in it."] }]] },
          ],
        ],
      },
    ]);
    expect(first).toMatchObject({ version: "0.1.0", parts: [] });
  });

  it("asks for the day of a version that has none", () => {
    expect(() => releasesIn(small, {})).toThrow("0.2.0 has no day in scripts/release/days.json");
  });

  it("reads code, bold words and links in each other", () => {
    expect(inline("**`a`**, [`b` c](https://d.example/), `` e`f `` and `<v  >`")).toEqual([
      { strong: [{ code: "a" }] },
      ", ",
      { href: "https://d.example/", words: [{ code: "b" }, " c"] },
      ", ",
      { code: "e`f" },
      " and ",
      { code: "<v  >" },
    ]);
  });

  it.each(["| a | b |", "> a", "1. a", "* a", "![a](b.png)", "a `b", "a **b", "a <b>c</b>"])(
    "stops at what it can't draw: %s",
    (text) => {
      expect(() => blocksOf(text)).toThrow(/changelog/);
    },
  );

  // They become the changelog of the next version, on a day when nobody has time for this.
  it("can read every note that waits for the next version", () => {
    const folder = join(repoRoot(), ".changeset");
    const notes = readdirSync(folder).filter(
      (name) => name.endsWith(".md") && name !== "README.md",
    );
    const wrong = notes.flatMap((name) => {
      const [, , text = ""] = readRepo(`.changeset/${name}`).split(/^---$/m);
      try {
        releasesIn(`## 0.2.0\n\n${text.trim()}\n`, days);
        return [];
      } catch (error) {
        return [`${name}: ${(error as Error).message}`];
      }
    });
    expect(wrong).toEqual([]);
  });
});

describe("the versions on the site", () => {
  it("are those that npm has, the newest first", () => {
    vi.stubEnv("NPM_VERSION", "0.2.1");
    expect(releases().map(({ version }) => version)).toEqual(["0.2.1", "0.2.0", "0.1.0"]);
    vi.stubEnv("NPM_VERSION", "");
    const { version } = JSON.parse(readRepo("packages/ui/package.json"));
    expect(releases()[0]?.version).toBe(version);
  });

  it("are compared by their numbers", () => {
    expect(isLater("0.10.0", "0.9.1")).toBe(true);
    expect(isLater("0.2.1", "0.2.1")).toBe(false);
    expect(isLater("0.2.9", "1.0.0")).toBe(false);
  });

  it("have a page each, with the changelog above them", () => {
    vi.stubEnv("NPM_VERSION", "0.2.0");
    const paths = allPages(items).flatMap(({ group, path }) =>
      group === "changelog" ? [path] : [],
    );
    expect(paths).toEqual(["/changelog/", "/changelog/0-2-0/", "/changelog/0-1-0/"]);
  });

  it("give no part of a page an address twice", () => {
    for (const { version, parts } of releases()) {
      const ids = [
        "in-short",
        ...parts.flatMap(({ id, groups }) => [id, ...groups.map((g) => g.id)]),
      ];
      expect(
        ids.filter((id, at) => id === "" || ids.indexOf(id) !== at),
        version,
      ).toEqual([]);
    }
  });

  it("lead to pages that are there, also from the days of another address", () => {
    const links = releases().flatMap(({ opening, parts }) => [
      ...linksOf(opening),
      ...parts.flatMap(({ blocks, groups }) =>
        [blocks, ...groups.map((g) => g.blocks)].flatMap(linksOf),
      ),
    ]);
    expect(links.length).toBeGreaterThan(20);
    // One that is gone loses its link on the page. So far none is: a page that moves leaves a note where it was.
    expect(links.filter((href) => !ownAddress(href))).toEqual([]);
    const old = "https://chrisholloway5.github.io/glowyx-ui/docs";
    expect(ownAddress(`${old}/components/`)).toBe("/docs/components/");
    expect(ownAddress(`${old}/getting-started/#nextjs-with-webpack`)).toBe(
      "/docs/nextjs/#with-webpack",
    );
    expect(ownAddress(`${old}/gone/`)).toBeUndefined();
    expect(ownAddress("https://base-ui.com")).toBe("https://base-ui.com");
  });

  it("say their day in words, wherever the site is built", () => {
    expect(inWords("2026-12-24")).toBe("24 December 2026");
  });
});

describe("the changelog as text", () => {
  const page = (path: string) => {
    const found = allPages(items).find((each) => each.path === path);
    if (!found) throw new Error(`No page ${path}`);
    return found;
  };

  it("leads from all versions to each, and moves the headings of one up", () => {
    const all = changelogMarkdown(page("/changelog/"));
    expect(all).toContain(
      "- [0.2.1](https://glowyx-ui.com/changelog/0-2-1/index.md), 26 December 2026: Charts,",
    );
    const one = changelogMarkdown(page("/changelog/0-2-0/"));
    expect(one.startsWith("# Version 0.2.0\n\n")).toBe(true);
    expect(one).toContain("\n## New\n");
    expect(one).toContain("\n### Forms and inputs\n");
    expect(one).not.toContain("\n#### ");
  });

  it("is a feed with an entry for each version, whose text stays text", () => {
    const all = releasesIn(small.replace("a file", "a `<Link>` & more"), days);
    const feed = atomFeed(
      [...all].map((each) => ({ ...each, opening: each.parts[0]?.blocks ?? each.opening })),
    );
    expect(feed.match(/<entry>/g)).toHaveLength(2);
    expect(feed).toContain("<updated>2027-02-03T00:00:00Z</updated>\n<author>");
    expect(feed).toContain("<id>https://glowyx-ui.com/changelog/0-2-0/</id>");
    // Once for the HTML in it, and once more for the feed around that.
    expect(feed).toContain("&lt;code&gt;&amp;lt;Link&amp;gt;&lt;/code&gt; &amp;amp; more");
    expect(feed.replaceAll(/<\/?[a-z][^<>]*>|<\?xml[^>]*>/g, "")).not.toMatch(/[<>]/);
  });
});
