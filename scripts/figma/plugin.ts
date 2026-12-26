/** Builds the plugin with the kit's data in it, as the three files that Figma reads. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateRawSync } from "node:zlib";
import { build } from "vite";
import type { Kit } from "../../apps/figma/src/kit.ts";
import type { PartName } from "../../apps/figma/src/talk.ts";
import { repo } from "../items/load.ts";

const PLUGIN = join(repo, "apps", "figma");
export const OUT = join(PLUGIN, "dist");

/** A part as the window unpacks it: JSON, deflated, as base64. */
export const pack = (part: unknown): string =>
  deflateRawSync(JSON.stringify(part), { level: 9 }).toString("base64");

/** The kit in the parts that the main code asks for one by one. */
export function partsOf({ parts, iconSets, ...head }: Kit): Record<PartName, string> {
  return Object.fromEntries([
    ["head", pack(head)],
    ...Object.entries(iconSets).map(([id, icons]) => [`icons/${id}`, pack(icons)]),
    ...Object.entries(parts).map(([id, part]) => [`component/${id}`, pack(part)]),
  ]) as Record<PartName, string>;
}

/** One script of the plugin. Figma runs its main code in a small engine of its own, so it gets older code. */
export async function script(entry: string, target: string): Promise<string> {
  const made = await build({
    configFile: false,
    logLevel: "error",
    build: {
      write: false,
      minify: false,
      target,
      lib: { entry: join(PLUGIN, "src", entry), formats: ["iife"], name: "kit" },
    },
  });
  const [bundle] = [made].flat();
  if (!bundle || !("output" in bundle)) throw new Error(`${entry} gave no script`);
  return bundle.output[0].code;
}

/** Fills a place in the window's page. What goes in may have a "$" in it. */
function fill(page: string, place: string, text: string): string {
  if (!page.includes(place)) throw new Error(`window.html has no "${place}"`);
  return page.replace(place, () => text);
}

export async function buildPlugin(kit: Kit, folder = OUT): Promise<{ bytes: number }> {
  const [code, window] = await Promise.all([
    script("main.ts", "es2017"),
    script("ui/window.ts", "es2022"),
  ]);
  const page = readFileSync(join(PLUGIN, "src", "ui", "window.html"), "utf8");
  const data = JSON.stringify(partsOf(kit));
  const ui = fill(
    fill(page, "/* window */", window.replaceAll("</script", "<\\/script")),
    'type="application/json">{}</script>',
    `type="application/json">${data}</script>`,
  );
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, "manifest.json"), readFileSync(join(PLUGIN, "manifest.json")));
  writeFileSync(join(folder, "code.js"), code);
  writeFileSync(join(folder, "ui.html"), ui);
  return { bytes: ui.length };
}
