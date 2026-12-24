import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Features, type Selector, transform } from "lightningcss";
import { compile } from "tailwindcss";
import { describe, expect, it } from "vitest";

const themes = join(import.meta.dirname, "..", "..", "packages", "ui", "src", "themes");

/** The file as an app with Tailwind gets it, with a rule of its own for each nested block. */
async function built(css: string): Promise<string> {
  const { build } = await compile(`@tailwind utilities;\n${css}`);
  const code = Buffer.from(build([]));
  return transform({ filename: "app.css", code, include: Features.Nesting }).code.toString();
}

/** Whether the element itself has to have a class, an id or a tag, or be the root or a host. */
function isNamed(selector: Selector): boolean {
  const last = selector.map(({ type }) => type).lastIndexOf("combinator") + 1;
  return selector
    .slice(last)
    .some(
      (part) =>
        part.type === "class" ||
        part.type === "id" ||
        part.type === "type" ||
        (part.type === "pseudo-class" && (part.kind === "host" || part.kind === "root")),
    );
}

/** How many selectors there are, and how many of them a browser tries on every element of a page. */
function count(css: string): { all: number; everywhere: number } {
  let all = 0;
  let everywhere = 0;
  transform({
    filename: "app.css",
    code: Buffer.from(css),
    visitor: {
      Rule: {
        style(rule) {
          for (const selector of rule.value.selectors) {
            all += 1;
            if (!isNamed(selector)) everywhere += 1;
          }
        },
      },
    },
  });
  return { all, everywhere };
}

/** Tailwind's own, with the first values of its variables: *, ::before, ::after and ::backdrop. */
const TAILWINDS = 4;

// A browser tries such a rule on every element, each time that it looks at one. Tailwind had made two
// hundred of a rule that mixes fifty colours, and the variants of a slider then took a minute on a phone.
describe.each(readdirSync(themes).filter((name) => name.endsWith(".css")))("%s", (name) => {
  it("stays as it is written in an app with Tailwind, and has few rules for every element", async () => {
    const css = readFileSync(join(themes, name), "utf8");
    const app = count(await built(css));
    expect(app.all).toBeLessThanOrEqual(count(css).all + TAILWINDS);
    expect(app.everywhere).toBeLessThanOrEqual(12);
  });
});
