import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { themeClasses, themeSettings } from "../../packages/ui/src/lib/theme-settings.ts";
import { repo } from "../items/load.ts";

const folder = join(repo, "packages/ui/src/themes");
const present = existsSync(folder) ? readdirSync(folder) : [];

/** The file of each setting, as the comments in theme-settings.ts name it, and what its classes begin with. */
const files = {
  brand: ["preset-brand.css", "brand-"],
  gray: ["preset-gray.css", "grays-"],
  corners: ["preset-radius.css", "corners-"],
  density: ["preset-density.css", "density-"],
  depth: ["preset-shadow.css", "depth-"],
  fields: ["preset-field.css", "fields-"],
  focus: ["preset-focus.css", "focus-style-"],
  motion: ["preset-motion.css", "motion-"],
  text: ["preset-text.css", "letters-"],
  night: ["preset-night.css", "night-"],
  contrast: ["mode-contrast.css", "contrast-"],
  signals: ["mode-signals.css", "signals-"],
  wireframe: ["../styles/tokens.css", "wireframe"],
} as const satisfies Record<keyof typeof themeSettings, readonly [string, string]>;

/** Classes that go beside a value and aren't one: they change what a value does. */
const beside = ["density-force"];

const settings = Object.entries(themeSettings) as [
  keyof typeof themeSettings,
  readonly (string | boolean)[],
][];

describe("the theme settings", () => {
  // A file that isn't written yet has nothing to compare. Once it is there, its classes are these.
  it.each(settings.filter(([key]) => existsSync(join(folder, files[key][0]))))(
    "%s has the classes of its file, no more and no less",
    (key, values) => {
      const [file, beginning] = files[key];
      const css = readFileSync(join(folder, file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      const inFile = Array.from(css.matchAll(/\.([a-z][\w-]*)/g), ([, name = ""]) => name);
      const given = values.map((value) => themeClasses({ [key]: value })).filter(Boolean);
      const named = inFile.filter((name) => name.startsWith(beginning) && !beside.includes(name));
      expect([...new Set(named)].sort()).toEqual([...given].sort());
    },
  );

  it("name every preset that there is", () => {
    const known = Object.values(files).map(([file]) => file as string);
    const presets = present.filter((file) => /^preset-.*\.css$/.test(file));
    expect(presets.filter((file) => !known.includes(file))).toEqual([]);
  });

  it("name the file of each setting in their comments", () => {
    const source = readFileSync(join(repo, "packages/ui/src/lib/theme-settings.ts"), "utf8");
    for (const [key, [file]] of Object.entries(files)) {
      if (key !== "wireframe") expect(source, key).toContain(file);
    }
  });
});
