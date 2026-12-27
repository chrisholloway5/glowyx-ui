import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { functionsOf, isHelper } from "../../../apps/docs/src/content/helpers.ts";
import type { Item } from "../../../apps/docs/src/content/item.ts";
import { hasPage, isDrawn, itemHref } from "../../../apps/docs/src/content/kinds.ts";
import { allPages } from "../../../apps/docs/src/content/pages.ts";
import { INDEX_NOW_KEY, SITE_URL } from "../../../apps/docs/src/content/site.ts";
import { counts } from "../../../apps/docs/src/lists/counts.ts";
import { iconGroups } from "../../../apps/docs/src/lists/groups.ts";
import { loadItems } from "../../items/load.ts";
import { lastChanges } from "../last-changes.ts";
import { robotsTxt, textFiles } from "./texts.ts";

let items: Item[];
let files: ReadonlyMap<string, string | Uint8Array>;
beforeAll(async () => {
  items = await loadItems();
  files = await textFiles(items);
});
const text = (path: string) => String(files.get(path));

describe("the texts of the site", () => {
  it("have a Markdown twin for every piece", () => {
    const missing = items
      .filter(hasPage)
      .filter((item) => !files.has(`${itemHref(item).slice(1)}index.md`));
    expect(missing.map(({ id }) => id)).toEqual([]);
  });

  it("list every page that is there in the sitemap, in order, and no other", () => {
    const listed = [...text("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
    const there = allPages(items).filter(({ soon }) => !soon);
    expect(listed).toEqual(there.map(({ path }) => `${SITE_URL}${path}`));
    expect(text("sitemap.xml")).not.toContain(`${SITE_URL}/blocks/`);
  });

  it("lead from llms.txt only to twins that exist, or that a guide's page becomes", () => {
    const guides = new Set(
      allPages(items).flatMap(({ group, path }) => (group === "guides" ? [path] : [])),
    );
    const links = [...text("llms.txt").matchAll(/\((https:[^)]+)\)/g)].flatMap(([, url = ""]) =>
      url.startsWith(`${SITE_URL}/`) ? [url.slice(SITE_URL.length)] : [],
    );
    expect(links.length).toBeGreaterThan(4);
    const lost = links.filter(
      (path) => !files.has(path.slice(1)) && !guides.has(path.replace("index.md", "") as "/"),
    );
    expect(lost).toEqual([]);
  });

  it("count in a category what its page shows, without the fonts of Typography", () => {
    const drawn = items.filter(isDrawn).filter(({ category }) => category === "typography");
    const path = "docs/categories/typography/index.md";
    expect(text("llms.txt")).toContain(`/${path}) (${drawn.length})`);
    expect(text(path).match(/^- \[/gm)).toHaveLength(drawn.length);
  });

  it("name every helper function with the file that has it, and count them all", () => {
    const helpers = items.filter(isHelper);
    const twin = text("docs/helpers/index.md");
    const lost = helpers.flatMap((item) => {
      const line = twin.split("\n").find((each) => each.includes(`(\`${item.id}\`): `)) ?? "";
      return functionsOf(item).filter((name) => !line.includes(`\`${name}\``));
    });
    expect(lost).toEqual([]);
    const all = helpers.flatMap(functionsOf).length;
    expect(text("llms.txt")).toContain(`/docs/helpers/index.md) (${all})`);
  });

  it("name each icon once, in the twin of its category, which that of all icons leads to", () => {
    const all = text("docs/icons/index.md");
    const twins = [...all.matchAll(/\((https:[^)]+)\): (\d+) icons/g)];
    expect(twins).toHaveLength(Object.keys(iconGroups).length);
    const named = twins.flatMap(([, url = "", count]) => {
      const names = text(url.slice(SITE_URL.length + 1)).match(/^- \w+Icon: /gm) ?? [];
      expect(names, url).toHaveLength(Number(count));
      return names;
    });
    expect(new Set(named).size).toBe(counts.drawings);
    // A file that a chat reads whole.
    expect(all.length).toBeLessThan(15_000);
    expect(text("llms.txt")).not.toContain("/docs/icons/time/");
  });

  it("are those of the asked pieces alone in development", async () => {
    const some = await textFiles(items, new Set(["button"]));
    expect([...some.keys()]).toEqual(["docs/components/button/index.md", "glowyx-ui.jpg"]);
  });
});

describe("the key for IndexNow", () => {
  it("lies at the root, in a file that is named after it", () => {
    expect(INDEX_NOW_KEY).toMatch(/^[a-f0-9]{32}$/);
    expect(text(`${INDEX_NOW_KEY}.txt`)).toBe(INDEX_NOW_KEY);
  });
});

describe("robots.txt", () => {
  it("is only for a site at the root of its host", () => {
    expect(robotsTxt("https://example.org")).toBe(
      "User-agent: *\nAllow: /\n\nSitemap: https://example.org/sitemap.xml\n",
    );
    expect(robotsTxt("https://example.com/glowyx-ui")).toBeUndefined();
  });
});

describe("lastChanges", () => {
  it("gives the day of each file's last commit, and nothing without a history", () => {
    const folder = mkdtempSync(join(tmpdir(), "glowyx-days-"));
    try {
      expect(lastChanges(["."], folder).size).toBe(0);
      const git = (day: string, ...args: string[]) =>
        spawnSync("git", ["-c", "user.name=a", "-c", "user.email=a@example.com", ...args], {
          cwd: folder,
          env: {
            ...process.env,
            GIT_COMMITTER_DATE: `${day}T12:00:00Z`,
            GIT_AUTHOR_DATE: `${day}T12:00:00Z`,
          },
        });
      git("2026-01-01", "init", "-q");
      for (const [day, name] of [
        ["2026-01-02", "größe.ts"],
        ["2026-02-03", "b.ts"],
      ] as const) {
        writeFileSync(join(folder, name), day);
        git(day, "add", ".");
        git(day, "commit", "-qm", "x");
      }
      expect(Object.fromEntries(lastChanges(["."], folder))).toEqual({
        "größe.ts": "2026-01-02",
        "b.ts": "2026-02-03",
      });
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
