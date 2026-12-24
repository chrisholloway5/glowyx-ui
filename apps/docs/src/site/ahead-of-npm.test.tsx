// @vitest-environment jsdom
import { prerender } from "react-dom/static";
import { afterEach, expect, it, vi } from "vitest";
import { type GuideSlug, guideList } from "../content/guides";
import { AheadOfNpm } from "./ahead-of-npm";
import { drawnGuide } from "./drawn-guide.test-util";
import { Snippet } from "./guide-parts";

afterEach(() => vi.unstubAllEnvs());

/** The sentences about npm in a guide, each with the paths that it names. */
async function notesOf(slug: GuideSlug) {
  const { page } = await drawnGuide(slug);
  return [...page.querySelectorAll("p")]
    .filter((p) => p.textContent.startsWith("The version on npm doesn't have "))
    .map((p) => ({ p, paths: [...p.querySelectorAll("code")].map((code) => code.textContent) }));
}

it("says nothing while npm has all that a guide names", async () => {
  expect(await notesOf("theming")).toEqual([]);
});

it("says what npm doesn't have yet, once in a section, after what names it", async () => {
  vi.stubEnv("NPM_VERSION", "0.2.0");
  vi.stubEnv("NPM_EXPORTS", ". ./theme.css ./styles.css ./themes/preset-density.css");
  const notes = await notesOf("theming");
  expect(notes.map(({ p }) => p.textContent)).toContain(
    "The version on npm doesn't have glowyx-ui/colors.css, glowyx-ui/colors/teal.css or glowyx-ui/type-scale.css yet. The next one will.",
  );
  const named = notes.flatMap(({ paths }) => paths);
  expect(named).toContain("glowyx-ui/themes/preset-brand.css");
  expect(named).not.toContain("glowyx-ui/themes/preset-density.css");
  const inSections = notes.flatMap(({ p, paths }) =>
    paths.map((path) => `${p.closest("section")?.getAttribute("aria-labelledby")} ${path}`),
  );
  expect(inSections).toEqual([...new Set(inSections)]);
});

it("doesn't part a sentence that ends in a colon from the code it leads to", async () => {
  vi.stubEnv("NPM_VERSION", "0.2.0");
  vi.stubEnv("NPM_EXPORTS", ".");
  const before: string[] = [];
  for (const { slug } of guideList) {
    for (const { p } of await notesOf(slug))
      before.push(p.previousElementSibling?.textContent ?? "");
  }
  expect(before.length).toBeGreaterThan(10);
  expect(before.filter((text) => /:\s*$/.test(text))).toEqual([]);
});

it("reads a file that a guide shows as well", async () => {
  vi.stubEnv("NPM_VERSION", "0.2.0");
  vi.stubEnv("NPM_EXPORTS", ". ./button");
  const { prelude } = await prerender(
    <AheadOfNpm>
      <Snippet file="shadow-root.tsx" />
    </AheadOfNpm>,
  );
  document.body.innerHTML = await new Response(prelude).text();
  expect(document.body.lastElementChild?.textContent).toBe(
    "The version on npm doesn't have glowyx-ui/styles.css yet. The next one will.",
  );
});

it("leaves the icons to their own guide, which says what to do until then", async () => {
  vi.stubEnv("NPM_VERSION", "0.1.0");
  vi.stubEnv("NPM_EXPORTS", ". ./button ./theme.css");
  expect(await notesOf("using-icons")).toEqual([]);
});
