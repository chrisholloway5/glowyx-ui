import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { SitePage } from "../../apps/docs/src/content/pages.ts";
import { SITE_URL } from "../../apps/docs/src/content/site.ts";
import { foundProblems } from "./found.ts";

const page: SitePage = {
  path: "/docs/components/menu/",
  title: "Menu",
  searchTitle: "React Menu component",
  description: "A list of actions that opens from a button.",
  names: [],
  group: "overlays",
};
const url = `${SITE_URL}${page.path}`;
const head = `<title>Menu</title><link rel="canonical" href="${url}"/><meta name="description" content="A list."/>
<meta property="og:image" content="${SITE_URL}/glowyx-ui.jpg"/><link rel="alternate" type="text/markdown" href="${url}index.md"/>`;
const data = '<script type="application/ld+json">{"@type":"BreadcrumbList"}</script>';
const whole = `<html><head>${head}</head><body>${data}</body></html>`;

let out: string;
const write = (file: string, text: string) => {
  mkdirSync(dirname(join(out, file)), { recursive: true });
  writeFileSync(join(out, file), text);
};
beforeEach(() => {
  out = mkdtempSync(join(tmpdir(), "glowyx-found-"));
  write("docs/components/menu/index.html", whole);
  write("docs/components/menu/index.md", "# Menu");
  write("glowyx-ui.jpg", "");
  write("sitemap.xml", `<urlset><url><loc>${url}</loc></url></urlset>`);
  write("llms.txt", `- [Menu](${url}index.md)\n- [Code](https://github.com/)`);
});
afterEach(() => rmSync(out, { recursive: true, force: true }));

describe("foundProblems", () => {
  it("has nothing to say about a page that is whole", async () => {
    expect(await foundProblems(out, [page])).toEqual([]);
  });

  it("names a page that isn't there, and what leads to it", async () => {
    rmSync(join(out, "docs"), { recursive: true });
    expect(await foundProblems(out, [page])).toEqual([
      `${page.path} isn't in the export`,
      `sitemap.xml names ${url}, which isn't there`,
      `llms.txt names ${url}index.md, which isn't there`,
    ]);
  });

  it("names what a page lacks", async () => {
    write("docs/components/menu/index.html", "<html><head></head><body></body></html>");
    expect(await foundProblems(out, [page])).toHaveLength(6);
    write(
      "docs/components/menu/index.html",
      whole.replace('"BreadcrumbList"}', '"BreadcrumbList"'),
    );
    expect(await foundProblems(out, [page])).toEqual([
      `${page.path}: its structured data can't be read`,
    ]);
    write("docs/components/menu/index.html", whole.replace("glowyx-ui.jpg", "share/menu.jpg"));
    expect(await foundProblems(out, [page])).toEqual([
      `${page.path}: the image of its links is missing: ${SITE_URL}/share/menu.jpg`,
    ]);
  });
});
