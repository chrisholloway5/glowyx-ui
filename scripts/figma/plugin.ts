/** Builds the plugin with the kit's data in it: the three files that Figma reads, and a ZIP to hand on. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateRawSync } from "node:zlib";
import { build } from "vite";
import type { Kit } from "../../apps/figma/src/kit.ts";
import type { PartName } from "../../apps/figma/src/talk.ts";
import { repo } from "../items/load.ts";
import { zip } from "./zip.ts";

const PLUGIN = join(repo, "apps", "figma");
export const OUT = join(PLUGIN, "dist");
/** What a release has of the kit, and the folder that it unpacks to. */
export const PACKED = "glowyx-ui-figma-kit";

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

/** The library's own licence, and the one of the drawings that its components take from Lucide. */
const licences = (): string =>
  [
    readFileSync(join(repo, "LICENSE"), "utf8").trim(),
    "Some of the drawings inside the components are from Lucide (https://lucide.dev):",
    readFileSync(join(repo, "node_modules", "lucide-react", "LICENSE"), "utf8").trim(),
    "",
  ].join("\n\n");

/** Gives the size of what Figma reads, and of the ZIP. */
export async function buildPlugin(
  kit: Kit,
  folder = OUT,
): Promise<{ bytes: number; zipped: number }> {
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
  const files = {
    "manifest.json": readFileSync(join(PLUGIN, "manifest.json")),
    "code.js": Buffer.from(code),
    "ui.html": Buffer.from(ui),
    // As plain text, which every computer opens.
    "README.txt": readFileSync(join(PLUGIN, "README.md")),
    "LICENSES.txt": Buffer.from(licences()),
  };
  const packed = zip(
    Object.fromEntries(
      Object.entries(files).map(([name, content]) => [`${PACKED}/${name}`, content]),
    ),
  );
  mkdirSync(folder, { recursive: true });
  for (const [name, content] of Object.entries(files)) writeFileSync(join(folder, name), content);
  writeFileSync(join(folder, `${PACKED}.zip`), packed);
  return {
    bytes: Object.values(files).reduce((sum, { length }) => sum + length, 0),
    zipped: packed.length,
  };
}
