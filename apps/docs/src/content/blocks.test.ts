import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { blocks } from "../blocks/index";
import { blockDocs } from "./blocks";
import { chartColoursCode, componentDocs } from "./components";

const docsRoot = join(import.meta.dirname, "..", "..");
const registry = JSON.parse(readFileSync(join(docsRoot, "..", "..", "registry.json"), "utf8")) as {
  items: { name: string; type: string; description: string; files: { path: string }[] }[];
};
const registryBlocks = registry.items.filter((item) => item.type === "registry:block");

describe("blockDocs", () => {
  it("gives every registry block a page, and every page a real block item", () => {
    expect(registryBlocks.length).toBeGreaterThan(0);
    expect(blockDocs.map((doc) => doc.registryName).sort()).toEqual(
      registryBlocks.map((item) => item.name).sort(),
    );
  });

  it("points every block page at a real block and its files", () => {
    for (const doc of blockDocs) {
      expect(blocks[doc.slug], doc.slug).toBeTypeOf("function");
      expect(doc.files.length, doc.slug).toBeGreaterThan(0);
      for (const file of doc.files)
        expect(existsSync(join(docsRoot, "src", "blocks", doc.slug, file)), file).toBe(true);
    }
    expect(Object.keys(blocks).sort()).toEqual(blockDocs.map((doc) => doc.slug).sort());
  });

  it("shows how to render every block, imported from where the CLI puts it", () => {
    for (const doc of blockDocs) {
      const file = doc.files[0]?.replace(/\.tsx$/, "");
      const path = `@/components/${doc.slug}/${file}`;
      const name = doc.usage.match(/^import \{ (\w+) \} from "([^"]+)";/);
      expect(name?.[2]).toBe(path);
      expect(blocks[doc.slug]?.name).toBe(name?.[1]);
      expect(doc.usage).toContain(`<${name?.[1]} />`);
    }
  });

  it("closes every backtick that marks code in what to change", () => {
    for (const doc of blockDocs)
      for (const { text } of doc.makeItYours) expect(text.split("`").length % 2, text).toBe(1);
  });

  it("shows the files and the description the registry gives", () => {
    for (const doc of blockDocs) {
      const item = registryBlocks.find(({ name }) => name === doc.registryName);
      expect(item?.description).toBe(doc.description);
      expect(item?.files.map(({ path }) => path)).toEqual(
        doc.files.map((file) => `apps/docs/src/blocks/${doc.slug}/${file}`),
      );
    }
  });

  // shadcn/ui's own greys are 1.5:1 on a white card, and the CLI keeps them.
  it("gives chart colours to paste for the dashboard's charts", () => {
    const dashboard = blockDocs.find(({ slug }) => slug === "analytics-dashboard");
    const colours = dashboard?.makeItYours.find(({ code }) => code === chartColoursCode);
    expect(colours?.lang).toBe("css");
    expect(colours?.text).toContain("shadcn/ui's default chart colours are greys");
  });

  it("links every component it is built with, and no other", () => {
    const slugs = componentDocs.map((doc) => doc.slug);
    for (const doc of blockDocs) {
      for (const { region, components } of doc.builtWith) {
        expect(components.length, region).toBeGreaterThan(0);
        for (const component of components) expect(slugs, region).toContain(component);
      }
      const source = doc.files
        .map((file) => readFileSync(join(docsRoot, "src", "blocks", doc.slug, file), "utf8"))
        .join("\n");
      const names = source.match(/import \{([^}]*)\} from "glowyx-ui"/)?.[1]?.split(/,\s*/) ?? [];
      const used = componentDocs.filter(({ imports }) =>
        imports.some((name) => names.some((imported) => imported.trim() === name)),
      );
      expect([...new Set(doc.builtWith.flatMap(({ components }) => components))].sort()).toEqual(
        used.map(({ slug }) => slug).sort(),
      );
    }
  });
});
