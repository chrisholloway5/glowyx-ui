import { expect, it } from "vitest";
import { fontForCli, fontProblems, fontRounds, googleFonts } from "./font.ts";

const inter = {
  family: "Inter",
  import: "Inter",
  variable: "--font-sans",
  fallback: "ui-sans-serif, sans-serif",
  dependency: "@fontsource-variable/inter",
  subsets: ["latin"],
  licence: "OFL-1.1",
  source: "https://example.com/inter",
} as const;

// @fontsource-variable names its families "… Variable", and the CLI writes `family` into the
// project's @theme as it is. So it has to be the whole value.
it("gives a variable font's family as its package names it, with what stands in for it", () => {
  expect(fontForCli(inter)).toEqual({
    family: "'Inter Variable', ui-sans-serif, sans-serif",
    provider: "google",
    import: "Inter",
    variable: "--font-sans",
    subsets: ["latin"],
    dependency: "@fontsource-variable/inter",
  });
});

it("gives a font with separate weights its plain name, and the weights", () => {
  const lora = {
    ...inter,
    family: "Lora",
    variable: "--font-serif",
    fallback: "ui-serif, serif",
    dependency: "@fontsource/lora",
    weights: ["400", "700"],
  } as const;
  expect(fontForCli(lora)).toMatchObject({
    family: "'Lora', ui-serif, serif",
    weight: ["400", "700"],
    dependency: "@fontsource/lora",
  });
});

// Without a selector the CLI gives a serif or a mono font to html, so to all of the app's text, and a
// heading font to nothing.
it("says which text gets a font that isn't the app's own", () => {
  const selectors = (["--font-sans", "--font-serif", "--font-mono", "--font-heading"] as const).map(
    (variable) => fontForCli({ ...inter, variable }).selector,
  );
  expect(selectors).toEqual([
    undefined,
    ".font-serif",
    "code, kbd, pre, samp",
    "h1, h2, h3, h4, h5, h6",
  ]);
  // A font for one language says so in its entry.
  const math = { ...inter, variable: "--font-math", selector: "math" } as const;
  expect(fontForCli(math).selector).toBe("math");
  expect(fontForCli({ ...inter, variable: "--font-thai" }).selector).toBe(".font-thai");
});

// An app has one font for each variable, and the next one takes its place.
it("puts fonts for the same variable into different rounds", () => {
  const variables = { a: "--font-sans", b: "--font-mono", c: "--font-sans", d: "--font-serif" };
  const variableOf = (name: string) => variables[name as keyof typeof variables];
  expect(fontRounds(["a", "b", "c", "d"], variableOf)).toEqual([["a", "b", "d"], ["c"]]);
});

it("finds a font that Google Fonts doesn't have so", () => {
  const google = googleFonts();
  const font = fontForCli(inter);
  expect(fontProblems(font, google)).toEqual([]);
  expect(fontProblems({ ...font, import: "Intter" }, google)).toEqual([
    'next/font/google has no "Intter"',
  ]);
  expect(fontProblems({ ...font, subsets: ["latin", "klingon"] }, google)).toEqual([
    'Inter has no subset "klingon"',
  ]);
  expect(fontProblems({ ...font, weight: ["400", "450"] }, google)).toEqual([
    'Inter has no weight "450"',
  ]);
  const lato = { ...font, import: "Lato", family: "'Lato', serif", dependency: "@fontsource/lato" };
  expect(fontProblems(lato, google)).toEqual(["Lato isn't a variable font: name its weights"]);
});
