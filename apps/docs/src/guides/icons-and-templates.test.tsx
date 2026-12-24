// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { componentName } from "../../../../scripts/icons/build";
import { drawingIds, readDrawing } from "../../../../scripts/icons/drawing";
import { SOFT, styles, TONE } from "../../../../scripts/icons/styles";
import { outputPathFor } from "../../../../scripts/registry/lib";
import { readRepo } from "../content/repo";
import { drawnGuide } from "../site/drawn-guide.test-util";

afterEach(() => vi.unstubAllEnvs());

describe("Using icons", () => {
  it("names icons that the package has, by paths that it has", async () => {
    const { snippets, text, page } = await drawnGuide("using-icons");
    const ids = new Set(drawingIds());
    const all = new Set([...ids].flatMap((id) => styles.map((style) => componentName(id, style))));
    const imports = snippets.flatMap((snippet) => [
      ...snippet.matchAll(/import \{ (\w+) \} from "glowyx-ui\/icons\/([\w-]+)"/g),
    ]);
    expect(imports.length).toBeGreaterThan(1);
    for (const [, name = "", id = ""] of imports) {
      expect(styles.map((style) => componentName(id, style))).toContain(name);
      expect(ids.has(id)).toBe(true);
    }
    const drawn = [...page.querySelectorAll("dt code")].map((code) => code.textContent);
    expect(drawn).toEqual(styles.map((style) => componentName("calendar", style)));
    for (const [name] of text.matchAll(/\bArrow\w+Icon\b/g)) expect(all.has(name)).toBe(true);
  });

  it("is right about the pale part and about what turns round", async () => {
    const { text } = await drawnGuide("using-icons");
    expect(text).toContain(`start at ${TONE}, and those with a pale line at ${SOFT}`);
    expect(readRepo("packages/ui/src/lib/create-icon.tsx")).toContain("var(--glowyx-icon-tone,");
    expect(readRepo("packages/ui/src/lib/create-icon.tsx")).toContain("rtl:-scale-x-100");
    expect(readDrawing("arrow-right").mirror).toBe(true);
    for (const id of ["clock", "check", "play"]) expect(readDrawing(id).mirror, id).toBeFalsy();
  });

  it("says so while npm has no icons", async () => {
    const words = "The icons aren't in the version on npm yet.";
    expect((await drawnGuide("using-icons")).text).not.toContain(words);
    vi.stubEnv("NPM_EXPORTS", ". ./button");
    expect((await drawnGuide("using-icons")).text).toContain(words);
  });
});

describe("Using templates", () => {
  it("copies a template that is there, and imports it from where the CLI puts it", async () => {
    const { page, snippetWith } = await drawnGuide("using-templates");
    const codes = [...page.querySelectorAll("code")].map((code) => code.textContent);
    const [, id = ""] = /@glowyx\/([\w-]+)/.exec(codes.join("\n")) ?? [];
    const { items } = JSON.parse(readRepo("registry.json")) as {
      items: { name: string; files: { path: string }[] }[];
    };
    // The CLI keeps what comes after "components" in a file's path.
    const files = items
      .find(({ name }) => name === id)
      ?.files.map(({ path }) => outputPathFor(path).split("/components/")[1]);
    expect(files).toEqual([`${id}/${id}.tsx`, `${id}/${id}-data.ts`]);
    expect(snippetWith("<main")).toContain(`from "@/components/${id}/${id}"`);
    // The class for a card that takes two places is the template's own, so it knows its widths.
    const wider = codes.find((code) => code?.includes("col-span")) ?? "";
    expect(readRepo(`apps/docs/src/blocks/${id}/${id}.tsx`)).toContain(`className="${wider}"`);
  });
});
