// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { StylesItem } from "../../content/item";
import { themeSort } from "../../content/kinds";
import { items } from "../../lists/items";
import { StylePage } from "./preset-page";

vi.mock("../code-block", () => ({
  CodeBlock: ({ code }: { code: string }) => <pre>{code}</pre>,
}));
vi.mock("../code/late-code", () => ({ LateCode: () => null }));
vi.mock("next/navigation", () => ({ usePathname: () => "/docs/themes/" }));

const styles = items.filter(
  (item): item is StylesItem =>
    item.kind === "theme" && "examples" in item && themeSort(item.id) === "style",
);
const ui = join(import.meta.dirname, "../../../../../packages/ui");
const { exports } = JSON.parse(readFileSync(join(ui, "package.json"), "utf8"));

describe.each(styles.map((item) => [item.id, item] as const))("the page of %s", (id, item) => {
  const examples = Object.fromEntries(
    item.examples.map((name) => [name, () => <i data-example={name} />]),
  );
  const page = document.createElement("div");
  page.innerHTML = renderToStaticMarkup(<StylePage item={item} examples={examples} />);

  it("shows every example, and imports only files that the package has", () => {
    const shown = Array.from(page.querySelectorAll<HTMLElement>("i[data-example]"));
    expect(shown.map(({ dataset }) => dataset.example)).toEqual([...item.examples]);
    const imported = Array.from(
      page.textContent?.matchAll(/glowyx-ui\/(themes\/[\w/-]+\.css)/g) ?? [],
      ([, file]) => file,
    );
    expect(imported).toEqual([`themes/${id}.css`, `themes/plain/${id}.css`]);
    for (const file of imported) expect(Object.keys(exports)).toContain(`./${file}`);
  });

  it("has a button for each class of the file, which copies its name", () => {
    const css = readFileSync(join(ui, "src/themes", `${id}.css`), "utf8");
    const names = Array.from(css.matchAll(/^@utility ([\w-]+) /gm), ([, name]) => `Copy ${name}`);
    expect(names.length).toBeGreaterThan(5);
    const buttons = Array.from(page.querySelectorAll("button[aria-label^='Copy ']"));
    expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual(
      expect.arrayContaining(names),
    );
  });

  it("says how it reads, and what screen readers get", () => {
    const section = (id: string) => page.querySelector(`section[aria-labelledby=${id}]`);
    expect(section("usage")?.textContent).toContain(item.usage);
    expect(section("accessibility")?.querySelector("li, p")).not.toBeNull();
  });
});

it("there are four of them", () => {
  expect(styles).toHaveLength(4);
});
