// @vitest-environment jsdom
import {
  act,
  cleanup,
  configure,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FontItem } from "../../content/item.ts";
import { pieceMarkdown } from "../../content/markdown.ts";
import { fontFiles } from "../../generated/font-files";
import { items } from "../../lists/items.ts";
import { FontsPage } from "../pages/fonts-page";
import { charactersOf, countSigns } from "./characters";
import { lettersIn, shrinkOf } from "./fit";
import { FontLicence } from "./font-licence";
import { fitOf } from "./fonts-gallery";
import { cssSnippet, fontUses, nextSnippet, npmSnippet, rulesSnippet } from "./install";
import { isFamily, isLatin, mixed } from "./order";
import { readSigns, signsOf } from "./signs";
import { headingWeight, weightsOf } from "./weights";

const fonts = items.filter((item) => item.kind === "font") as readonly FontItem[];
const families = fonts.filter(isFamily);
const byId = new Map(fonts.map((font) => [font.id, font]));
const font = (id: string) => byId.get(`font-${id}`) as FontItem;

afterEach(cleanup);
// The gallery draws more than five hundred lines, which a busy computer needs a while for.
configure({ asyncUtilTimeout: 5_000 });

describe("the order of the gallery", () => {
  it("has every family once, and several classes in any few lines", () => {
    const latin = families.filter(isLatin);
    const order = mixed(latin);
    expect(new Set(order)).toEqual(new Set(latin));
    for (let i = 0; i + 8 <= order.length; i += 4) {
      const classes = order.slice(i, i + 8).map(({ about }) => about.class);
      expect(new Set(classes).size, `from ${order[i]?.title}`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("the size of the visitor's words", () => {
  it("is what was asked for as long as it fits", () => {
    expect(fitOf(780, 22, 48)).toEqual({ line: 48, rows: 1 });
  });
  it("gets smaller for a longer text, and then takes several lines", () => {
    expect(fitOf(780, 60, 48).line).toBeCloseTo(24.7);
    expect(fitOf(780, 60, 48).rows).toBe(1);
    expect(fitOf(288, 80, 28)).toEqual({ line: 18, rows: 4 });
  });
  it("follows the browser's text size", () => {
    expect(fitOf(780, 10, 48, 32)).toEqual({ line: 96, rows: 1 });
  });
});

it("counts a sign of Chinese or Japanese as two letters, and an accent as none", () => {
  expect(lettersIn("Quay 7")).toBe(6);
  expect(lettersIn("人間")).toBeCloseTo(3.8);
  expect(lettersIn("e\u0301")).toBe(1);
});

describe("a font that reaches beyond its line", () => {
  it("stays as large as it is while its signs fit", () => {
    expect(shrinkOf({ baseline: 48, up: 36, down: 12, height: 65 })).toBe(1);
  });

  it("gets smaller by as much as it hangs out", () => {
    const line = { baseline: 48, up: 60, down: 60, height: 64 };
    const by = shrinkOf(line);
    expect(by).toBeGreaterThan(1);
    expect((line.baseline + line.down) / by).toBeLessThanOrEqual(line.height + 8);
    expect((line.up - line.baseline) / by).toBeLessThanOrEqual(8);
  });
});

describe("the code that brings fonts into an app", () => {
  it("loads a pairing's fonts, each once, and sets headings, text and code", () => {
    const uses = fontUses(font("pairing-bookish"), byId);
    expect(npmSnippet(uses)).toBe(
      "npm install @fontsource-variable/fraunces @fontsource-variable/source-sans-3 @fontsource-variable/source-code-pro",
    );
    expect(
      nextSnippet(uses),
    ).toBe(`import { Fraunces, Source_Code_Pro, Source_Sans_3 } from "next/font/google";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-heading",
});

const sourceSans3 = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-sans",
});

const sourceCodePro = Source_Code_Pro({
  subsets: ["latin"],
  variable: "--font-mono",
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={\`\${fraunces.variable} \${sourceSans3.variable} \${sourceCodePro.variable}\`}>
      <body>{children}</body>
    </html>
  );
}`);
    expect(rulesSnippet(uses)).toMatch(
      /^h1,\nh2,[\s\S]+--font-heading[\s\S]+body \{\n {2}font-family: var\(--font-sans\)/,
    );
  });

  it("names every constant and every variable once, for every font and pairing", () => {
    for (const item of fonts) {
      const uses = fontUses(item, byId);
      const code = nextSnippet(uses);
      const constants = [...code.matchAll(/^const (\S+) =/gm)].map(([, name]) => name);
      const variables = [...code.matchAll(/variable: "(\S+)"/g)].map(([, name]) => name);
      expect(constants.length, item.id).toBeGreaterThan(0);
      expect(new Set(constants).size, item.id).toBe(constants.length);
      expect(new Set(variables).size, item.id).toBe(variables.length);
      expect(
        constants.every((name) => /^[a-z][a-zA-Z\d]*$/.test(name ?? "")),
        item.id,
      ).toBe(true);
      for (const [, name] of rulesSnippet(uses).matchAll(/var\((\S+)\)/g))
        expect(variables, item.id).toContain(name);
    }
  });

  it("is the same in the Markdown of every font and pairing", () => {
    for (const item of fonts) {
      const uses = fontUses(item, byId);
      const text = pieceMarkdown(item);
      for (const code of [nextSnippet, rulesSnippet, npmSnippet, cssSnippet])
        expect(text, item.id).toContain(`\n${code(uses)}\n\`\`\``);
    }
  });

  it("keeps the commas of :is() on their line, and takes the whole of a font that isn't cut", () => {
    expect(rulesSnippet(fontUses(font("noto-sans-jp"), byId))).toBe(
      '[lang|="ja"],\n[lang|="ja"] :is(h1, h2, h3, h4, h5, h6) {\n  font-family: var(--font-japanese);\n}',
    );
    const maths = fontUses(font("stix-two-math"), byId);
    expect(nextSnippet(maths)).not.toContain("subsets");
    expect(cssSnippet(maths)).toContain('@import "@fontsource/stix-two-math/latin.css";');
  });
});

it("groups a font's signs by script, and counts those it doesn't show", () => {
  const signs = signsOf([..."AaБ1!€→é\u0301"].map((sign) => sign.codePointAt(0) as number));
  expect(charactersOf(signs, ["Latin", "Cyrillic", "Greek"])).toEqual([
    { title: "Latin", count: 3, signs: ["A", "a", "é"] },
    { title: "Cyrillic", count: 1, signs: ["Б"] },
    { title: "Digits and numbers", count: 1, signs: ["1"] },
    { title: "Punctuation", count: 1, signs: ["!"] },
    { title: "Currency", count: 1, signs: ["€"] },
    { title: "Arrows, maths and other signs", count: 1, signs: ["→"] },
  ]);
  expect(countSigns(signs)).toBe(9);
  // Every script that an entry names is one that Unicode knows by that name, or by another given here.
  for (const { id, about } of families)
    expect(
      () => charactersOf(readSigns(fontFiles[id]?.signs ?? ""), about.scripts),
      id,
    ).not.toThrow();
});

it("sets headings in a weight that the font has", () => {
  expect(headingWeight(font("fraunces"))).toBe(700);
  expect(headingWeight(font("abril-fatface"))).toBe(400);
  expect(weightsOf(font("poppins"))).toEqual([400, 500, 600, 700]);
  expect(weightsOf(font("playwrite-us-modern"))).toEqual([100, 200, 300, 400]);
});

it("shows the licence of every font with its notice in full", () => {
  for (const item of families) {
    const { container, unmount } = render(<FontLicence item={item} ours />);
    expect(container.querySelector("blockquote")?.textContent).toBe(item.about.copyright);
    expect(container.innerHTML).toContain(`href="${item.about.licenceText}"`);
    expect(container.innerHTML).toContain(`/fonts/${item.id}/licence.txt`);
    unmount();
  }
});

describe("loadFace", () => {
  const css = `@font-face{font-family:"A Variable";src:url("/fonts/a/a.woff2")}
@font-face{font-family:"B";src:url("/fonts/b/b.woff2")}
html:root{--font-sans:"A Variable"}`;
  const load = vi.fn(async () => []);
  beforeEach(() => {
    vi.resetModules();
    load.mockClear();
    Object.defineProperty(document, "fonts", { configurable: true, value: { load } });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    for (const style of document.querySelectorAll("style[data-face]")) style.remove();
  });

  it("brings the faces alone, once, and loads what the text needs", async () => {
    const fetched = vi.fn(async () => new Response(css));
    vi.stubGlobal("fetch", fetched);
    const { loadFace } = await import("./load-face");
    await Promise.all([loadFace("font-pair", "abc"), loadFace("font-pair", "жук")]);
    expect(fetched).toHaveBeenCalledTimes(1);
    const styles = document.querySelectorAll("style[data-face]");
    expect(styles).toHaveLength(1);
    expect(styles[0]?.textContent).not.toContain("html:root");
    expect(load.mock.calls).toContainEqual(['1em "A Variable"', "жук"]);
    expect(load.mock.calls).toContainEqual(['1em "B"', "abc"]);
  });

  it("asks for italics as italics, and for the file of a weight", async () => {
    const italic = '@font-face{font-family:"A Variable";src:url("/a.woff2");font-style:italic}';
    vi.stubGlobal("fetch", async () => new Response(italic));
    const { loadFace } = await import("./load-face");
    await loadFace("font-a/italic", "abc");
    await loadFace("font-a/italic", "abc", 700);
    expect(load.mock.calls).toEqual([
      ['italic 1em "A Variable"', "abc"],
      ['italic 700 1em "A Variable"', "abc"],
    ]);
  });

  it("fails when the file isn't there, and asks again the next time", async () => {
    const answers = [new Response("", { status: 404 }), new Response(css)];
    vi.stubGlobal("fetch", async () => answers.shift());
    const { loadFace } = await import("./load-face");
    await expect(loadFace("font-pair")).rejects.toThrow("404");
    await expect(loadFace("font-pair")).resolves.toBeUndefined();
  });
});

describe("the gallery", () => {
  const answers: Record<string, unknown> = {
    "/fonts/signs.json": Object.fromEntries(
      Object.entries(fontFiles).map(([id, { signs }]) => [id, signs]),
    ),
    "/search/fonts.json": fonts.map(({ id, title, keywords }) => [
      id,
      title,
      keywords.join(", "),
      "",
      "",
    ]),
  };
  beforeEach(() => {
    history.replaceState(null, "", "/docs/fonts/");
    const idle = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    vi.stubGlobal("IntersectionObserver", idle);
    vi.stubGlobal("ResizeObserver", idle);
    vi.stubGlobal("fetch", async (address: string) => Response.json(answers[address]));
  });
  afterEach(() => vi.unstubAllGlobals());

  const lines = () =>
    [...document.querySelectorAll("li")].filter(
      (line) => !line.hidden && line.querySelector("[data-sample]"),
    );
  const line = (name: string) => screen.getByRole("link", { name }).closest("li") as HTMLElement;
  const status = () => screen.getAllByRole("status")[0]?.textContent;

  it("sets every line in the visitor's words, and says what a font can't write", async () => {
    render(<FontsPage />);
    expect(status()).toBe(`${families.length} fonts, ${fonts.length - families.length} pairings`);
    fireEvent.change(screen.getByLabelText("Your words"), { target: { value: "Жук 7" } });
    await waitFor(() => expect(within(line("Anton")).getByText("Has no Ж у к")).toBeDefined());
    for (const each of lines())
      expect(each.querySelector("[data-sample]")?.textContent).toBe("Жук 7");
    expect(line("Inter").textContent).not.toContain("Has no");
    expect(line("Noto Sans JP").textContent).toContain("Only a part of it is here");
    expect(screen.getByRole("link", { name: "Inter" }).getAttribute("href")).toMatch(
      /^\/docs\/fonts\/font-inter\/?\?text=%D0%96%D1%83%D0%BA%207$/,
    );
  });

  it("shows words from an address as text, and no more than eighty signs of them", async () => {
    const text = `<img src=x onerror=alert(1)>${"a".repeat(200)}`;
    history.replaceState(null, "", `/docs/fonts/?text=${encodeURIComponent(text)}`);
    render(<FontsPage />);
    await act(async () => {});
    expect(line("Inter").querySelector("[data-sample]")?.textContent).toBe(text.slice(0, 80));
    expect(line("Inter").querySelector("img")).toBeNull();
  });

  it("finds by class, script, size and use, and says when nothing fits", async () => {
    history.replaceState(null, "", "/docs/fonts/?class=mono&script=Greek&size=40");
    render(<FontsPage />);
    const wanted = families.filter(
      ({ about }) =>
        about.class === "mono" && about.scripts.includes("Greek") && (about.latinKb ?? 0) <= 40,
    );
    await waitFor(() => expect(lines()).toHaveLength(wanted.length));
    expect(status()).toBe(`${wanted.length} of ${families.length} fonts`);
    fireEvent.change(screen.getByLabelText("Name or use"), { target: { value: "qwertz" } });
    await screen.findByText("No font here fits that.");
    fireEvent.click(screen.getByRole("button", { name: `show all ${families.length}` }));
    await waitFor(() => expect(lines()).toHaveLength(families.length));
  });

  it("says what the letters of another script weigh, and asks for a size with that", async () => {
    history.replaceState(null, "", "/docs/fonts/?size=40");
    render(<FontsPage />);
    await waitFor(() => expect(lines().length).toBeLessThan(families.length));
    const urdu = screen.getByRole("link", { name: "Noto Nastaliq Urdu", hidden: true });
    // Its Latin letters have 20 kB.
    expect(urdu.closest("li")?.textContent).toContain("Arabic, 239 kB");
    expect(urdu.closest("li")?.hidden).toBe(true);
    const parts = screen.getByRole("link", { name: "Noto Sans JP", hidden: true }).closest("li");
    expect(parts?.textContent).toContain("Japanese, in parts");
    expect(parts?.hidden).toBe(true);
  });

  it("leaves out the fonts that lack a sign, when asked, but none that it can't know of", async () => {
    render(<FontsPage />);
    const only = { name: "Only fonts with all your signs" };
    expect(screen.queryByRole("button", only)).toBeNull();
    fireEvent.change(screen.getByLabelText("Your words"), { target: { value: "Жук 7" } });
    fireEvent.click(await screen.findByRole("button", only));
    await waitFor(() => expect(lines().length).toBeLessThan(families.length));
    const names = lines().map((each) => each.querySelector("a")?.textContent);
    expect(names).toContain("Inter");
    expect(names).toContain("Noto Sans JP");
    expect(names).not.toContain("Anton");
    await waitFor(() => expect(location.search).toContain("signs=all"));
    fireEvent.change(screen.getByLabelText("Your words"), { target: { value: "" } });
    await waitFor(() => expect(lines()).toHaveLength(families.length));
  });

  it("leads to what stands below the long list, while it is there", async () => {
    render(<FontsPage />);
    for (const link of [/other scripts$/, /pairings$/]) {
      const href = screen.getByRole("link", { name: link }).getAttribute("href") ?? "";
      expect(document.querySelector(href)?.tagName).toBe("H2");
    }
    fireEvent.click(screen.getByRole("button", { name: "Slab" }));
    await waitFor(() => expect(screen.queryByRole("link", { name: /pairings$/ })).toBeNull());
  });

  it("ignores a filter it doesn't know", async () => {
    history.replaceState(null, "", "/docs/fonts/?class=gothic&script=Klingon&size=7");
    render(<FontsPage />);
    await act(async () => {});
    expect(lines()).toHaveLength(families.length);
  });
});
