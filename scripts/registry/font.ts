import { createRequire } from "node:module";
import { join } from "node:path";
import type { FontItem } from "../../apps/docs/src/content/item.ts";

/** A font in the form that shadcn 4.24.1 reads: the key `font` of a `registry:font` item. */
export interface CliFont {
  /** A whole CSS value. In a project without next/font, the CLI writes it into `@theme` as it is. */
  family: string;
  provider: "google";
  /** Its name in next/font/google. */
  import: string;
  variable: string;
  weight?: readonly string[];
  subsets?: readonly string[];
  /** The npm package that a project without next/font gets it from. */
  dependency: string;
}

/** An entry's font as the CLI takes it. */
export function fontForCli(font: FontItem["font"]): CliFont {
  // The variable fonts' packages name the family "Inter Variable", so that it can stand beside "Inter".
  const name = font.dependency.startsWith("@fontsource-variable/")
    ? `${font.family} Variable`
    : font.family;
  return {
    family: `'${name}', ${font.fallback}`,
    provider: "google",
    import: font.import,
    variable: font.variable,
    ...(font.weights && { weight: font.weights }),
    subsets: font.subsets,
    dependency: font.dependency,
  };
}

/** What next/font/google knows of a family. */
interface GoogleFont {
  weights: string[];
  subsets: string[];
}

/** Every family of next/font/google, by its name, from the copy of the list that Next.js brings. */
export function googleFonts(): Readonly<Record<string, GoogleFont>> {
  const docs = createRequire(join(import.meta.dirname, "..", "..", "apps", "docs", "package.json"));
  return docs("next/dist/compiled/@next/font/dist/google/font-data.json");
}

/** What would stop the font from loading in a Next.js project, which reads it from next/font/google. */
export function fontProblems(
  { import: name, weight, subsets = [] }: CliFont,
  google: Readonly<Record<string, GoogleFont>>,
): string[] {
  const font = google[name.replaceAll("_", " ")];
  if (!font) return [`next/font/google has no "${name}"`];
  const problems = subsets
    .filter((subset) => !font.subsets.includes(subset))
    .map((subset) => `${name} has no subset "${subset}"`);
  for (const each of weight ?? [])
    if (!font.weights.includes(each)) problems.push(`${name} has no weight "${each}"`);
  if (!weight && !font.weights.includes("variable"))
    problems.push(`${name} isn't a variable font: name its weights`);
  return problems;
}
