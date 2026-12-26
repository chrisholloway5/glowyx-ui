import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hasPage } from "../content/kinds.ts";
import { items } from "../lists/items.ts";
import { PageFoot } from "./page-foot.tsx";

/** The foot's links by their words, as they stand in the HTML. */
function linksOf(id: string): Record<string, string> {
  const item = items.filter(hasPage).find((each) => each.id === id);
  if (!item) throw new Error(`no piece "${id}"`);
  const html = renderToString(<PageFoot item={item} />).replaceAll("<!-- -->", "");
  return Object.fromEntries(
    [...html.matchAll(/<a [^>]*?href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map(
      ([, href = "", words = ""]) => [words, href.replaceAll("&amp;", "&")],
    ),
  );
}
const GITHUB = "https://github.com/chrisholloway5/glowyx-ui";

afterEach(() => vi.unstubAllEnvs());

describe("the foot of a piece's page", () => {
  it("leads to its Markdown, its source, the form for bugs and the changelog", () => {
    vi.stubEnv("NEXT_PUBLIC_BASE_PATH", "/glowyx-ui");
    vi.stubEnv("NPM_VERSION", "0.2.0");
    vi.stubEnv("NPM_EXPORTS", ". ./dialog");
    expect(linksOf("dialog")).toEqual({
      "This page as Markdown": "/glowyx-ui/docs/components/dialog/index.md",
      "Source on GitHub": `${GITHUB}/blob/main/packages/ui/src/components/ui/dialog.tsx`,
      "Report a problem": `${GITHUB}/issues/new?template=bug_report.yml&title=Dialog%3A%20`,
      // A build of the site puts the slash at its end.
      "On npm: 0.2.0": "/changelog",
    });
  });

  it("says when npm hasn't got the piece yet", () => {
    vi.stubEnv("NPM_VERSION", "0.2.0");
    vi.stubEnv("NPM_EXPORTS", ". ./dialog");
    expect(Object.keys(linksOf("menu"))).toContain("Not on npm yet: newer than 0.2.0");
    vi.stubEnv("NPM_VERSION", "0.0.0");
    expect(Object.keys(linksOf("menu"))).toContain("Not on npm yet");
  });

  it.each(["analytics-dashboard", "font-geist", "theme"])("says nothing of npm for %s", (id) => {
    vi.stubEnv("NPM_EXPORTS", ". ./dialog");
    expect(Object.keys(linksOf(id))).toEqual([
      "This page as Markdown",
      "Source on GitHub",
      "Report a problem",
    ]);
  });
});
