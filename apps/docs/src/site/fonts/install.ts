import type { FontItem } from "../../content/item.ts";
import { stackOf } from "./family.ts";

type Font = FontItem["font"];

/** The code that brings fonts into an app: one font, or all those of a pairing, headings first. */

const quoted = (values: readonly string[]) => values.map((value) => `"${value}"`).join(", ");

/** "Source_Sans_3" → "sourceSans3" */
export const constantOf = ({ import: name }: Font): string =>
  name
    .split("_")
    .map((word, i) =>
      i > 0
        ? word.charAt(0).toUpperCase() + word.slice(1)
        : /^[A-Z\d]+$/.test(word)
          ? word.toLowerCase()
          : word.charAt(0).toLowerCase() + word.slice(1),
    )
    .join("");

const nextCall = (font: Font) =>
  [
    `const ${constantOf(font)} = ${font.import}({`,
    // Google doesn't cut every font into subsets, and next/font takes no list for those.
    ...(font.subsets.length > 0 ? [`  subsets: [${quoted(font.subsets)}],`] : []),
    ...(font.weights ? [`  weight: [${quoted(font.weights)}],`] : []),
    `  variable: "${font.variable}",`,
    "});",
  ].join("\n");

export function nextSnippet(uses: readonly FontUse[]): string {
  const fonts = fontsIn(uses);
  const names = fonts.map((font) => `${constantOf(font)}.variable`);
  const className = names.length === 1 ? names[0] : `\`\${${names.join("} ${")}}\``;
  return `import { ${fonts
    .map((font) => font.import)
    .sort()
    .join(", ")} } from "next/font/google";

${fonts.map(nextCall).join("\n\n")}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={${className}}>
      <body>{children}</body>
    </html>
  );
}`;
}

/** A font, and what is set in it. */
export interface FontUse {
  font: Font;
  selector: string;
}

/** What is set in a font when its entry doesn't say: the page's text, or what has Tailwind's class for a serif. */
const usual: Partial<Record<Font["variable"], string>> = { "--font-serif": ".font-serif" };

/**
 * A family by itself, or the fonts of a pairing. There a family with two jobs is loaded once, and
 * headings in the text's font need no rule.
 */
export function fontUses(
  { font, pairing }: Pick<FontItem, "font" | "pairing">,
  byId: ReadonlyMap<string, FontItem>,
): FontUse[] {
  if (!pairing) return [{ font, selector: font.selector ?? usual[font.variable] ?? "body" }];
  const { heading, body, mono, arabic, script } = pairing;
  const own = (id?: string) => (id ? byId.get(id)?.font : undefined);
  const use = (found: Font | undefined, selector = found?.selector ?? "body") =>
    found ? [{ font: found, selector }] : [];
  return [
    ...(heading === body ? [] : use(heading === mono ? own(mono) : font, font.selector)),
    ...use(own(body), "body"),
    ...use(own(mono)),
    ...use(own(arabic)),
    ...use(own(script)),
  ];
}

const fontsIn = (uses: readonly FontUse[]): Font[] => [...new Set(uses.map(({ font }) => font))];

/** One selector a line. A comma inside :is(…) stays where it is. */
const lines = (selector: string) => selector.replace(/,\s*(?![^(]*\))/g, ",\n");

/** The rules that set text in the fonts. */
export const rulesSnippet = (uses: readonly FontUse[]): string =>
  uses
    .map(({ font, selector }) => `${lines(selector)} {\n  font-family: var(${font.variable});\n}`)
    .join("\n\n");

/** The stylesheets of a font's package that an app imports. */
export const sheetsFor = ({ dependency, weights, subsets }: Font): string[] => {
  // Uncut, it has all its signs in one file, for which the stylesheet of one weight names the Latin ones alone.
  if (weights?.length === 1 && subsets.length === 0) return [`${dependency}/latin.css`];
  return weights?.map((weight) => `${dependency}/${weight}.css`) ?? [dependency];
};

export const npmSnippet = (uses: readonly FontUse[]): string =>
  `npm install ${fontsIn(uses)
    .map(({ dependency }) => dependency)
    .join(" ")}`;

export const cssSnippet = (uses: readonly FontUse[], stack: (font: Font) => string = stackOf) =>
  `${fontsIn(uses)
    .flatMap(sheetsFor)
    .map((sheet) => `@import "${sheet}";`)
    .join("\n")}

:root {
${fontsIn(uses)
  .map((font) => `  ${font.variable}: ${stack(font)};`)
  .join("\n")}
}

${rulesSnippet(uses)}`;

/** The stylesheet with a font's italics, in its package. */
export const italicFile = ({ weights }: Pick<Font, "weights">): string => {
  const weight = weights?.find((each) => each === "400") ?? weights?.[0];
  return `${weight ? `${weight}-italic` : "wght-italic"}.css`;
};

/** The same, as an app imports it. */
export const italicSheet = (font: Font): string => `${font.dependency}/${italicFile(font)}`;
