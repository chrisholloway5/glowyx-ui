// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from "vitest";
import { kitFonts } from "../../../../scripts/figma/fonts";
import { categories } from "../content/kinds";
import { readRepo } from "../content/repo";
import { type DrawnGuide, drawnGuide } from "../site/drawn-guide.test-util";

describe("Figma kit", () => {
  let guide: DrawnGuide;
  beforeAll(async () => {
    guide = await drawnGuide("figma-kit");
  });

  it("makes the plugin with commands that the repository has", () => {
    const { scripts } = JSON.parse(readRepo("package.json")) as { scripts: object };
    const run = [...guide.snippetWith("git clone").matchAll(/^npm run ([\w:]+)$/gm)];
    expect(run.map(([, name]) => name)).toEqual(["build", "figma:kit"]);
    for (const [, name] of run) expect(scripts).toHaveProperty([name ?? ""]);
  });

  it("calls the file of a release as the script names it", () => {
    const [, name] = /PACKED = "(.+)"/.exec(readRepo("scripts/figma/plugin.ts")) ?? [];
    expect(guide.text).toContain(
      `each release on GitHub has the plugin among its files, as ${name}.zip`,
    );
  });

  it("calls the plugin, its button and its fonts by their names", () => {
    const { name } = JSON.parse(readRepo("apps/figma/manifest.json")) as { name: string };
    expect(guide.text).toContain(`choose Plugins, Development, ${name}.`);
    expect(readRepo("apps/figma/src/ui/window.html")).toContain("Make the kit</button>");
    expect(guide.text).toContain("press Make the kit");
    expect(readRepo("apps/figma/src/ui/window.html")).toContain("<span>Everything</span>");
    expect(guide.text).toContain("set the one at Overlays");
    expect(Object.values(categories)).toContain("Overlays");
    for (const font of Object.values(kitFonts)) expect(guide.text).toContain(font);
  });

  it("says that the plugin hasn't run in Figma until there is a file that it made", () => {
    const isOut = !/COMMUNITY_URL: string \| undefined = undefined;/.test(
      readRepo("apps/docs/src/guides/figma-kit.tsx"),
    );
    expect(guide.text.includes("hasn't run in Figma itself yet")).toBe(!isOut);
    expect(readRepo("apps/figma/README.md").includes("hasn't run in Figma itself yet")).toBe(
      !isOut,
    );
  });

  it("says what the variables are about", () => {
    const [, names = ""] =
      /export const collections = \[(.+)\]/.exec(readRepo("apps/figma/src/kit.ts")) ?? [];
    const [, listed = ""] = /Variables for ([^.]+)\./.exec(guide.text) ?? [];
    expect(listed.split(/, | and /)).toEqual(JSON.parse(`[${names.toLowerCase()}]`));
  });
});
