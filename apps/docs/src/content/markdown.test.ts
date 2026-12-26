import { afterEach, describe, expect, it, vi } from "vitest";
import { items } from "../lists/items.ts";
import type { PageItem } from "./item.ts";
import { hasPage, isDrawn, themeSort } from "./kinds.ts";
import { fence, listMarkdown, llmsText, neededFor, pieceMarkdown } from "./markdown.ts";
import { allPages } from "./pages.ts";
import { REGISTRY_URL, SITE_URL } from "./site.ts";
import { isOut, startCommand } from "./templates.ts";
import { hasTwin } from "./twins.ts";

const pieces = items.filter(hasPage);
const texts = new Map(pieces.map((item) => [item.id, pieceMarkdown(item)]));
const textOf = (id: string) => texts.get(id) ?? "";
const ids = new Set(items.map(({ id }) => id));
const pages = allPages(items);

/** The text without its blocks of code. */
const prose = (text: string) => text.replace(/^(`{3,})[\s\S]*?^\1$/gm, "```");
const headingsOf = (text: string) => [...prose(text).matchAll(/^(#+) (.+)$/gm)];

/** Every piece whose Markdown fails, by id: one test for all of them, which names each that is wrong. */
const wrong = (fails: (text: string, item: PageItem) => boolean) =>
  pieces.filter((item) => fails(textOf(item.id), item)).map(({ id }) => id);

afterEach(() => vi.unstubAllEnvs());

describe("a piece's page as Markdown", () => {
  it("starts with its name, what it is for and where the page is", () => {
    expect(
      wrong(
        (text, { title, description }) =>
          !text.startsWith(`# ${title}\n\n${description}\n\n- Page: ${SITE_URL}`),
      ),
    ).toEqual([]);
  });

  it("has nothing in it that a mistake leaves behind", () => {
    expect(wrong((text) => /\[object |^undefined|: undefined/m.test(prose(text)))).toEqual([]);
  });

  it("has no empty section, and no heading twice", () => {
    const empty = /^(#+) .+\n\n(?=(#+) )/gm;
    expect(
      wrong((text) =>
        [...prose(text).matchAll(empty)].some(
          ([, one = "", next = ""]) => next.length <= one.length,
        ),
      ),
    ).toEqual([]);
    expect(
      wrong((text) => {
        const seconds = headingsOf(text).flatMap(([, level, title]) =>
          level === "##" ? [title] : [],
        );
        return new Set(seconds).size < seconds.length;
      }),
    ).toEqual([]);
  });

  it("has as many cells in each row of a table as in its head", () => {
    const cells = (line: string) => line.replaceAll("\\|", "").split("|").length;
    expect(
      wrong((text) =>
        prose(text)
          .split("\n\n")
          .filter((part) => part.startsWith("| "))
          .some((part) => new Set(part.trim().split("\n").map(cells)).size > 1),
      ),
    ).toEqual([]);
  });

  it("names every piece that its code needs, and only pieces there are", () => {
    const named = (text: string) =>
      text
        .split(`${REGISTRY_URL}/`)
        .slice(1)
        .flatMap((rest) => /^([\w-]+)\.json/.exec(rest)?.[1] ?? []);
    // A template is an app of its own and not in the registry: one command starts it, once it works.
    const isNamed = (text: string, item: PageItem) =>
      item.kind === "template"
        ? text.includes(startCommand(item)) === isOut(item)
        : named(text).includes(item.id);
    expect(
      wrong((text, item) => !isNamed(text, item) || named(text).some((each) => !ids.has(each))),
    ).toEqual([]);
    expect(
      neededFor("dialog", [
        'import { Button, Dialog } from "glowyx-ui";\nimport { Bold } from "lucide-react";',
      ]),
    ).toEqual({
      pieces: ["button"],
      packages: ["lucide-react"],
    });
  });

  it("gives a template's command and file once npm has its package, and its sections before", () => {
    for (const item of pieces) {
      if (item.kind !== "template") continue;
      vi.stubEnv("NPM_VERSION", item.since);
      const out = pieceMarkdown(item);
      expect(out).toContain(`/tree/v${item.since}/templates/${item.id}"`);
      expect(out).toContain(`${SITE_URL}/templates/${item.id}.zip`);
      vi.stubEnv("NPM_VERSION", "0.0.1");
      const before = pieceMarkdown(item);
      expect(before).not.toMatch(/create-next-app|\.zip/);
      for (const section of item.pages.flatMap(({ sections }) => sections)) {
        expect(before).toContain(`${REGISTRY_URL}/${section}.json`);
      }
      for (const { path } of item.pages) expect(before).toContain(`(\`${path}\`)`);
    }
  });

  it("names the sections of a template's page, and none where it has none", () => {
    for (const item of pieces) {
      if (item.kind !== "template") continue;
      const [{ title, path, does }] = item.pages;
      const line = `${title} (\`${path}\`): ${does}`;
      const withSections = (...sections: string[]) =>
        pieceMarkdown({ ...item, pages: [{ title, path, does, sections }] });
      expect(withSections("legal-page")).toContain(`${line} Its sections: [`);
      expect(withSections()).toContain(`${line}\n`);
    }
  });

  it("marks the props that have to be there, and puts them first", () => {
    const required = pieces.filter(isDrawn).flatMap(({ id, props }) =>
      props.flatMap(({ component, rows }) => {
        const names = Object.entries(rows).flatMap(([name, row]) => (row.required ? [name] : []));
        return names.length > 0 ? [{ id, component, names }] : [];
      }),
    );
    for (const { id, component, names } of required) {
      const table =
        textOf(id).split(`### ${component}\n\n`).at(-1)?.split("\n\n")[0]?.split("\n").slice(2) ??
        [];
      expect(table.slice(0, names.length).every((line) => line.includes("| required |"))).toBe(
        true,
      );
    }
  });

  it("keeps the order of the page", () => {
    const order = [
      "Installation",
      "Usage",
      "Examples",
      "Props",
      // It speaks of "the Several triggers example above".
      "One dialog, several triggers",
      "Keyboard and accessibility",
    ];
    const there = headingsOf(textOf("dialog")).map(([, , title = ""]) => title);
    expect(there.filter((title) => order.includes(title))).toEqual(order);
  });

  it("says how ready styles come into an app, with Tailwind, without it and as a copy", () => {
    const text = textOf("effect-shadows");
    for (const line of [
      '@import "glowyx-ui/themes/effect-shadows.css";',
      'import "glowyx-ui/themes/plain/effect-shadows.css";',
      '@import "../styles/effect-shadows.css";',
    ])
      expect(text).toContain(`\n${line}\n`);
    const there = headingsOf(text).map(([, , title = ""]) => title);
    const order = ["Installation", "Usage", "Examples", "Keyboard and accessibility", "Its file"];
    expect(there.filter((title) => order.includes(title))).toEqual(order);
  });

  it("brings a preset with one file, with Tailwind and without it", () => {
    expect(
      wrong(
        (text, { id }) =>
          id.startsWith("preset-") &&
          (!text.includes(`"glowyx-ui/themes/${id}.css"`) || text.includes("themes/plain/")),
      ),
    ).toEqual([]);
  });

  it("names the class of each theme that has one", () => {
    expect(
      wrong((text, { id, kind }) => {
        // The page of a preset may name a theme's class too, to say how to change that theme.
        const isTheme = kind === "theme" && themeSort(id) === "theme";
        const [, name] = (isTheme && /^ *\.(theme-[\w-]+) \{/m.exec(text)) || [];
        return name !== undefined && !text.includes(`<html class="${name}">`);
      }),
    ).toEqual([]);
  });

  it("gives next/font no list of subsets for a font that Google doesn't cut", () => {
    expect(textOf("font-inter")).toContain('\n  subsets: ["latin"],\n');
    expect(textOf("font-stix-two-math")).toContain('STIX_Two_Math({\n  weight: ["400"],\n');
    expect(wrong((text) => text.includes("subsets: []"))).toEqual([]);
  });

  it("writes an address that starts from the page as a whole one", () => {
    expect(textOf("context-menu")).toContain(`(${SITE_URL}/docs/components/menu/)`);
  });

  it("says when npm hasn't got it yet, and then only", () => {
    vi.stubEnv("NPM_EXPORTS", ". ./dialog ./button-variants");
    const item = (id: string) => pieces.find((each) => each.id === id) as PageItem;
    expect(pieceMarkdown(item("button"))).toContain("The version on npm doesn't have Button yet.");
    expect(pieceMarkdown(item("dialog"))).not.toContain("on npm yet");
    expect(pieceMarkdown(item("analytics-dashboard"))).not.toContain("on npm yet");
    const list = listMarkdown(
      pages.find(({ path }) => path === "/docs/components/") as (typeof pages)[number],
      pieces.filter(isDrawn),
    );
    expect(list).toMatch(/^- \[Button\].+ Not in the version on npm yet\.$/m);
    expect(list).not.toMatch(/^- \[Dialog\].+ Not in the version on npm yet\.$/m);
  });

  it("says it once, and of the whole package, before the first release", () => {
    vi.stubEnv("NPM_VERSION", "0.0.0");
    vi.stubEnv("NPM_EXPORTS", ".");
    const dialog = pieces.find(({ id }) => id === "dialog") as PageItem;
    expect(pieceMarkdown(dialog)).toContain("The package isn't on npm yet.");
    expect(llmsText([], () => 0)).toContain("The package isn't on npm yet");
    const page = pages.find(({ path }) => path === "/docs/components/") as (typeof pages)[number];
    expect(listMarkdown(page, [dialog])).not.toContain("on npm yet");
  });
});

describe("a block of code", () => {
  it("stays whole when it has a fence of its own", () => {
    expect(fence("md", "```\na\n```\n")).toBe("````md\n```\na\n```\n````");
  });
});

describe("llms.txt", () => {
  const twins = pages.filter(
    (page) => hasTwin(page) && !pieces.some(({ title }) => title === page.title),
  );
  const text = llmsText(twins, () => 7);

  it("names every guide and every list once, and stays short enough to be read whole", () => {
    for (const { path } of twins.filter(({ group }) => group === "guides" || group === "browse"))
      expect(text.split(`${SITE_URL}${path}index.md)`)).toHaveLength(2);
    expect(text.length).toBeLessThan(12_000);
  });

  it("leaves out what has no page yet", () => {
    for (const { path } of pages.filter(({ soon }) => soon))
      expect(text).not.toContain(`${SITE_URL}${path}index.md`);
  });
});
