import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const folder = join(import.meta.dirname, "styles");
const files = readdirSync(folder).filter((name) => name.endsWith(".css"));

it.each(files)("%s asks for no pseudo-element inside :is(), which would never match", (name) => {
  const css = readFileSync(join(folder, name), "utf8").replaceAll(/\/\*[\s\S]*?\*\//g, "");
  expect(css.match(/:(?:is|where)\([^)]*::[^)]*\)/g)).toBeNull();
});
