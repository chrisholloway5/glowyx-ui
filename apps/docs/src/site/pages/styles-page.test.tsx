// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { StylesItem } from "../../content/item";
import { items } from "../../lists/items";
import { StylesPage } from "./styles-page";

vi.mock("../code-block", () => ({
  CodeBlock: ({ code }: { code: string }) => <pre>{code}</pre>,
}));
vi.mock("../code-file", () => ({ CodeFile: () => null }));

const styles = items.filter(
  (item): item is StylesItem => item.kind === "theme" && "examples" in item,
);
const { exports } = JSON.parse(
  readFileSync(join(import.meta.dirname, "../../../../../packages/ui/package.json"), "utf8"),
);

describe.each(styles.map((item) => [item.id, item] as const))("the page of %s", (id, item) => {
  const examples = Object.fromEntries(
    item.examples.map((name) => [name, () => <i data-example={name} />]),
  );
  const page = document.createElement("div");
  page.innerHTML = renderToStaticMarkup(<StylesPage item={item} examples={examples} />);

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
});

it("there are four of them", () => {
  expect(styles).toHaveLength(4);
});
