import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fullPageMetadata, pageAt, pageMetadata, shareImage } from "./page-metadata.ts";

const site = vi.hoisted(() => ({ verification: {} as { google?: string; bing?: string } }));
vi.mock("../content/site.ts", async (load) => ({
  ...(await load<object>()),
  verification: site.verification,
}));
const root = vi.hoisted(() => ({ folder: "" }));
vi.mock("../content/repo.ts", async (load) => {
  const real = await load<typeof import("../content/repo.ts")>();
  return { ...real, repoRoot: () => root.folder || real.repoRoot() };
});

const HOST = "https://glowyx-ui.com";
const DIALOG = "/docs/components/dialog/";

afterEach(() => {
  if (root.folder) rmSync(root.folder, { recursive: true });
  root.folder = "";
  delete site.verification.google;
  delete site.verification.bing;
});

/** A repository whose site has these share images. */
function withShares(...names: string[]) {
  root.folder = mkdtempSync(join(tmpdir(), "shares-"));
  const folder = join(root.folder, "apps", "docs", "public", "share");
  mkdirSync(folder, { recursive: true });
  for (const name of names) writeFileSync(join(folder, `${name}.jpg`), "");
}

describe("pageMetadata", () => {
  it("gives a piece its title, its description and its own address", () => {
    const { title, description, alternates } = pageMetadata(DIALOG);
    expect(title).toBe("React Dialog component");
    expect(description).toBe(pageAt(DIALOG).description);
    expect(alternates?.canonical).toBe(`${HOST}${DIALOG}`);
  });

  it("names the page's Markdown, where it has one", () => {
    expect(pageMetadata(DIALOG).alternates?.types).toEqual({
      "text/markdown": `${HOST}${DIALOG}index.md`,
    });
    expect(pageMetadata("/").alternates?.types).not.toHaveProperty("text/markdown");
  });

  it("names the feed of new versions on the front page and in the changelog", () => {
    const feed = [{ url: `${HOST}/changelog/feed.xml`, title: "New versions" }];
    for (const path of ["/", "/changelog/", "/changelog/0-1-0/"])
      expect(pageMetadata(path).alternates?.types).toHaveProperty(["application/atom+xml"], feed);
    expect(Object.keys(pageMetadata(DIALOG).alternates?.types ?? {})).toEqual(["text/markdown"]);
  });

  it("says what a shared link shows", () => {
    withShares("dialog");
    expect(pageMetadata(DIALOG)).toMatchObject({
      openGraph: {
        siteName: "Glowyx UI",
        title: "React Dialog component",
        url: `${HOST}${DIALOG}`,
        images: [
          {
            url: `${HOST}/share/dialog.jpg`,
            width: 1200,
            height: 630,
            alt: expect.stringMatching(/^Dialog: A window over the page/),
          },
        ],
      },
      twitter: { card: "summary_large_image", images: [{ url: `${HOST}/share/dialog.jpg` }] },
    });
  });

  it("shows the site's own image for a page without one", () => {
    withShares("dialog");
    expect(shareImage("/docs/components/menu/")).toBe(`${HOST}/glowyx-ui.jpg`);
    expect(shareImage("/docs/getting-started/")).toBe(`${HOST}/glowyx-ui.jpg`);
  });

  it("doesn't add the site's name to the front page's title a second time", () => {
    expect(pageMetadata("/").title).toEqual({ absolute: expect.stringContaining("Glowyx UI") });
  });

  it("proves whose site it is on the front page and nowhere else", () => {
    expect(pageMetadata("/").verification).toBeUndefined();
    Object.assign(site.verification, { google: "g1", bing: "b1" });
    expect(pageMetadata("/").verification).toEqual({
      google: "g1",
      other: { "msvalidate.01": "b1" },
    });
    expect(pageMetadata(DIALOG).verification).toBeUndefined();
  });

  it("keeps a template that stands alone out of search engines", () => {
    const alone = fullPageMetadata("/docs/blocks/analytics-dashboard/");
    expect(alone).toMatchObject({
      title: "Analytics dashboard, full page",
      robots: { index: false },
      openGraph: { images: [{ width: 1200 }] },
    });
    expect(alone.alternates).toBeUndefined();
    expect(alone.openGraph).not.toHaveProperty("url");
  });

  it("stops at an address that no page has", () => {
    expect(() => pageMetadata("/x/")).toThrow('No page "/x/"');
  });
});
