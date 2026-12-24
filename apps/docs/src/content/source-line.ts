/**
 * The line that brings a piece's classes into an app whose stylesheet imports glowyx-ui/theme-only.css.
 * `files` is the piece's row of lists/files.ts. The path is right for a stylesheet one folder below
 * node_modules, such as src/index.css or app/globals.css: Tailwind takes no package's name here.
 */
export function sourceLine(files: readonly string[]): string {
  if (files.length === 0) return "";
  const names = files.length === 1 ? files[0] : `{${files.join(",")}}`;
  return `@source "../node_modules/glowyx-ui/dist/${names}.js";`;
}
