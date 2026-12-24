import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type ComponentType, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import * as library from "../../index.js";

/** Every icon that draws itself with stateIconProps, by the name the package gives it. */
const folder = import.meta.dirname;
const names = readdirSync(folder)
  .filter((file) => file.endsWith(".tsx") && !file.includes(".test."))
  .map((file) => readFileSync(join(folder, file), "utf8"))
  .filter((source) => source.includes("stateIconProps("))
  .flatMap((source) => [...source.matchAll(/^export const (\w+Icon)\b/gm)].map(([, name]) => name));

describe("an icon with two states", () => {
  it.each(names)("%s is an image with an aria-label, not one that is hidden", (name) => {
    const Icon = (library as unknown as Record<string, ComponentType<{ "aria-label": string }>>)[
      String(name)
    ];
    if (!Icon) throw new Error(`${name} isn't exported`);
    document.body.innerHTML = renderToStaticMarkup(createElement(Icon, { "aria-label": "Named" }));
    const svg = document.querySelector("svg");
    expect(svg).toHaveAttribute("aria-label", "Named");
    expect(svg).toHaveAttribute("role", "img");
    expect(svg).not.toHaveAttribute("aria-hidden");
  });
});
