// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from "vitest";
import { readSnippet } from "../content/recipes";
import { readRepo } from "../content/repo";
import { type DrawnGuide, drawnGuide } from "../site/drawn-guide.test-util";

/** next/link keeps the slash at the end of an address, as next.config.ts asks for. */
vi.hoisted(() => {
  process.env.__NEXT_TRAILING_SLASH = "true";
});

const tokens = readRepo("packages/ui/src/styles/tokens.css");

describe("Theming by hand", () => {
  let guide: DrawnGuide;
  beforeAll(async () => {
    guide = await drawnGuide("theming");
  });

  it("shows the lines it gives at work, on a part of the page alone", () => {
    const css = guide.page.querySelector("style[data-href='brand-sample']")?.textContent ?? "";
    const values = (text: string) => [...text.matchAll(/--[\w-]+: [^;]+;/g)].map(([line]) => line);
    expect(values(css)).toEqual(values(readSnippet("brand.css")));
    expect(css.match(/^.*\{$/gm)).toEqual([
      "html:not(.wireframe) .brand-sample {",
      "html.dark:not(.wireframe) .brand-sample {",
    ]);
    expect(guide.page.querySelectorAll(".brand-sample [data-slot=button]")).toHaveLength(2);
  });

  it("names the class that the wireframe mode has in the theme", () => {
    const [, name = ""] = /<html class="(\w+)"/.exec(guide.snippetWith("wireframe")) ?? [];
    expect(tokens).toMatch(new RegExp(`^(?:\\.${name})+,$`, "m"));
  });

  it("shows a light part of a dark page with classes that the theme has", () => {
    expect(guide.snippetWith('<aside class="light">')).toContain('<html class="dark">');
    expect(tokens).toMatch(/^ {2}\.dark \.light,$/m);
    // The same selectors as the theme's, or such a part would have the theme's colours, not the app's.
    expect(guide.snippetWith("\n.dark .light {")).toMatch(/^:root,\n\.dark \.light \{/);
  });

  // wireframe.spec.ts holds in a browser what that section says.
  it("leads from the wireframe mode to what a prefix changes for it", () => {
    const section = guide.page.getElementById("wireframe-mode")?.closest("section");
    const links = [...(section?.querySelectorAll("a") ?? [])].map((a) => a.getAttribute("href"));
    expect(links).toContain("/docs/getting-started/#prefix-or-v3");
  });

  it("is right about the share of --radius that a field, a card and a button take", () => {
    const { tokens: shared } = JSON.parse(readRepo("packages/ui/src/tokens/layout.json")) as {
      tokens: Record<string, { derives?: string }>;
    };
    const share = (kind: string) => shared[`glowyx-radius-${kind}`]?.derives;
    expect(guide.text).toContain(
      "a field has a little less, a card a quarter more, and a button four times as much",
    );
    expect(share("field")).toBe("calc(var(--radius) * 0.875)");
    expect(share("card")).toBe("calc(var(--radius) * 1.25)");
    expect(share("control")).toBe("calc(var(--radius) * 4)");
  });

  it("says that charts need whole colours, and which to put in place of shadcn/ui's greys", () => {
    expect(guide.text).toContain("shadcn/ui's default chart colours are greys");
    expect(guide.text).toContain("Charts need whole colours, such as hsl(12 76% 61%)");
    expect(guide.snippetWith("--chart-5:").match(/--chart-\d:/g)).toHaveLength(10);
  });
});
