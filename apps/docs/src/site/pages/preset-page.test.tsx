// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { StylesItem } from "../../content/item";
import { themeSort } from "../../content/kinds";
import { items } from "../../lists/items";
import { classesOf } from "../themes/class-file";
import { ModePage, PresetPage, StylePage } from "./preset-page";

vi.mock("../code-block", () => ({
  CodeBlock: ({ code }: { code: string }) => <pre>{code}</pre>,
}));
vi.mock("../code/late-code", () => ({ LateCode: () => null }));
vi.mock("next/navigation", () => ({ usePathname: () => "/docs/themes/" }));

const ofSort = (sort: "style" | "preset" | "mode") =>
  items.filter(
    (item): item is StylesItem =>
      item.kind === "theme" && "examples" in item && themeSort(item.id) === sort,
  );
const styles = ofSort("style");
const ui = join(import.meta.dirname, "../../../../../packages/ui");
const { exports } = JSON.parse(readFileSync(join(ui, "package.json"), "utf8"));
const sectionOf = (page: Element, id: string) =>
  page.querySelector(`section[aria-labelledby=${id}]`);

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
    expect(sectionOf(page, "usage")?.textContent).toContain(item.usage);
    expect(sectionOf(page, "accessibility")?.querySelector("li, p")).not.toBeNull();
  });
});

describe.each(ofSort("preset").map((item) => [item.id, item] as const))(
  "the page of %s",
  (id, item) => {
    const examples = Object.fromEntries(
      item.examples.map((name) => [name, () => <i data-example={name} />]),
    );
    const page = document.createElement("div");
    page.innerHTML = renderToStaticMarkup(<PresetPage item={item} examples={examples} />);

    it("shows every example, and imports one file, with Tailwind and without", () => {
      const shown = Array.from(page.querySelectorAll<HTMLElement>("i[data-example]"));
      expect(shown.map(({ dataset }) => dataset.example)).toEqual([...item.examples]);
      const imported = page.textContent?.match(/glowyx-ui\/themes\/[\w/-]+\.css/g) ?? [];
      expect([...new Set(imported)]).toEqual([`glowyx-ui/themes/${id}.css`]);
      expect(Object.keys(exports)).toContain(`./themes/${id}.css`);
    });

    it("has a button for each class of the file, which copies its name", () => {
      const css = readFileSync(join(ui, "src/themes", `${id}.css`), "utf8");
      const names = classesOf(css).map(({ name }) => `Copy ${name}`);
      expect(names.length).toBeGreaterThan(1);
      const buttons = Array.from(page.querySelectorAll("button[aria-label^='Copy ']"));
      expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual(
        expect.arrayContaining(names),
      );
    });

    it("says how it reads, and what screen readers get", () => {
      expect(sectionOf(page, "usage")?.textContent).toContain(item.usage);
      expect(sectionOf(page, "accessibility")?.querySelector("li, p")).not.toBeNull();
    });

    it("shows the focus where the classes are about it, and nowhere else", () => {
      const focused = page.querySelectorAll("[role=group] [data-focused]");
      const forms = page.querySelectorAll("[role=group][aria-label^='A form with']");
      expect(focused).toHaveLength(id === "preset-focus" ? forms.length : 0);
    });
  },
);

describe.each(ofSort("mode").map((item) => [item.id, item] as const))(
  "the page of %s",
  (_, item) => {
    const examples = Object.fromEntries(
      item.examples.map((name) => [name, () => <i data-example={name} />]),
    );
    const page = document.createElement("div");
    page.innerHTML = renderToStaticMarkup(<ModePage item={item} examples={examples} />);

    it("lists the variables of a theme that it changes, and none of Tailwind's own", () => {
      const names = Array.from(
        sectionOf(page, "changes")?.querySelectorAll("tbody tr > :first-child") ?? [],
        ({ textContent }) => textContent,
      );
      expect(names).toContain("--success");
      expect(names.filter((name) => name?.startsWith("--tw-"))).toEqual([]);
    });
  },
);

it.each([
  ["preset", PresetPage, "Presets"],
  ["mode", ModePage, "Modes"],
  ["style", StylePage, "Styles"],
] as const)("the page of a %s leads to the gallery, and to its part of it", (sort, Page, part) => {
  const [item] = ofSort(sort);
  if (!item) throw new Error(`There is no ${sort}`);
  const examples = Object.fromEntries(item.examples.map((name) => [name, () => null]));
  const page = document.createElement("div");
  page.innerHTML = renderToStaticMarkup(<Page item={item} examples={examples} />);
  const links = Array.from(page.querySelectorAll("nav[aria-label=Path] a"));
  expect(links.map(({ textContent }) => textContent)).toEqual(["Themes", part]);
  expect(links[1]?.getAttribute("href")).toMatch(
    new RegExp(`^/docs/themes/?#${part.toLowerCase()}$`),
  );
});

it("there are four files of ready styles", () => {
  expect(styles).toHaveLength(4);
});
