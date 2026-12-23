/**
 * Lints the files the registry check installed with the React rules of shadcn's own templates.
 * The Vite, Astro and monorepo templates turn on this preset themselves, the Next.js one through
 * eslint-config-next, and TanStack Start's has no React rules (shadcn 4.24.1).
 */
import * as parser from "@babel/eslint-parser";
import reactHooks from "eslint-plugin-react-hooks";

export default [
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      // typescript-eslint's parser needs TypeScript 6, and this repository is on 7.
      parser,
      parserOptions: {
        requireConfigFile: false,
        babelOptions: { parserOpts: { plugins: ["typescript", "jsx"] } },
      },
    },
  },
  { files: ["**/*.{ts,tsx}"], ...reactHooks.configs.flat.recommended },
];
