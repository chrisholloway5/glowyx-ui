// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from "vitest";
import { readSnippet } from "../content/recipes";
import { readRepo } from "../content/repo";
import { type DrawnGuide, drawnGuide } from "../site/drawn-guide.test-util";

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
    const [, name] = /class="(\w+)"/.exec(guide.snippetWith("<html class=")) ?? [];
    expect(readRepo("packages/ui/src/styles/tokens.css")).toContain(`.${name}.${name} {`);
  });
});
