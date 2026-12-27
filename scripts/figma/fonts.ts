/** The fonts that the kit is measured in: those that everybody has in Figma, from their npm packages. */
import pinned from "../docs/font-files.json" with { type: "json" };
import { openPackage } from "../docs/fonts/package.ts";

/** What stands in for the three kinds of font that the library asks for. */
export const kitFonts = {
  sans: "Inter",
  mono: "JetBrains Mono",
  serif: "Source Serif 4",
} as const;

const packages: Record<string, string> = {
  Inter: "@fontsource-variable/inter",
  "JetBrains Mono": "@fontsource-variable/jetbrains-mono",
  "Source Serif 4": "@fontsource-variable/source-serif-4",
};

let css: Promise<string> | undefined;

/** Their `@font-face` rules with the files inside, upright and slanted. */
export function fontFiles(): Promise<string> {
  css ??= Promise.all(
    Object.entries(packages).map(async ([family, name]) => {
      const about = (
        pinned as Record<
          string,
          { version: string; integrity: string; files: object; italic?: object }
        >
      )[name];
      if (!about) throw new Error(`font-files.json has no ${name}`);
      const open = openPackage(name, about);
      const face = async (file: string, style: string) =>
        `@font-face{font-family:"${family}";font-style:${style};font-weight:100 900;src:url(data:font/woff2;base64,${(await open(`files/${file}`)).toString("base64")}) format("woff2")}`;
      const files = [
        ...Object.keys(about.files).map((file) => [file, "normal"] as const),
        ...Object.keys(about.italic ?? {}).map((file) => [file, "italic"] as const),
      ].filter(([file]) => /-latin-wght-/.test(file));
      return (await Promise.all(files.map(([file, style]) => face(file, style)))).join("\n");
    }),
  ).then((faces) => faces.join("\n"));
  return css;
}
