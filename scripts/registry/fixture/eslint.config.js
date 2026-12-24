/**
 * The ESLint rules of the apps that shadcn's CLI makes with Vite (shadcn 4.24.1). They leave out the
 * React Refresh rule of Vite's own template, so this does too. The Next.js apps have these through
 * eslint-config-next.
 */
import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig({
  files: ["**/*.{ts,tsx}"],
  extends: [
    js.configs.recommended,
    tseslint.configs.recommended,
    reactHooks.configs.flat.recommended,
  ],
  languageOptions: { globals: globals.browser },
});
