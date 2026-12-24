/**
 * Lints the files the registry check installed with the React rules of shadcn's own templates.
 * The Vite, Astro and monorepo templates turn on this preset themselves, the Next.js one through
 * eslint-config-next, and TanStack Start's has no React rules (shadcn 4.24.1).
 */
import * as parser from "@babel/eslint-parser";
import reactHooks from "eslint-plugin-react-hooks";

/** How the files with this extension are read. */
const read = (extension, plugins) => ({
  files: [`**/*.${extension}`],
  languageOptions: {
    // typescript-eslint's parser needs TypeScript 6, and this repository is on 7.
    parser,
    parserOptions: { requireConfigFile: false, babelOptions: { parserOpts: { plugins } } },
  },
});

export default [
  // A .ts file holds no JSX: `<T>(items: T[]) => …` is a generic function there, not a tag.
  read("ts", ["typescript"]),
  read("tsx", ["typescript", "jsx"]),
  { files: ["**/*.{ts,tsx}"], ...reactHooks.configs.flat.recommended },
];
