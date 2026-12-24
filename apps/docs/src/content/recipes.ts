import { copied } from "./copied.ts";
import { readRepo } from "./repo.ts";
import { REGISTRY_URL } from "./site.ts";

export type Lang = "tsx" | "bash" | "css" | "json" | "html";

export type Step = {
  title: string;
  /** Plain text. `Backticks` mark code. */
  note?: string;
} & (
  | { run: string }
  | { write: string; lang: Lang; code: string }
  /** Code that goes straight after the first `after` in a file that is there. The reader sees `code`. */
  | { insert: string; after: string; lang: Lang; code: string }
);

export interface Recipe {
  steps: readonly Step[];
  /** What starts the app when the steps are done. */
  start: string;
}

/** Tailwind's own dark: classes follow the system until a stylesheet says this. */
export const darkClasses = "@custom-variant dark (&:where(.dark, .dark *));";

/** A file of src/snippets, without the line break at its end. */
export const readSnippet = (file: string): string =>
  readRepo(`apps/docs/src/snippets/${file}`).trimEnd();

const start = "npm run dev";

const pageColours = `body {
  background-color: var(--background);
  color: var(--foreground);
}`;

const viteApp: Step = {
  title: "Create the app",
  run: "npm create vite@latest my-app -- --template react-ts\ncd my-app",
};

const viteTailwind = `import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
});`;

const viteAlias = `import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});`;

/** The command that names our registry in a components.json. */
export const nameRegistry = `npx shadcn@latest registry add "@glowyx=${REGISTRY_URL}/{name}.json"`;

/** From an app with a components.json to our page: the same three steps wherever somebody copies. */
const copySteps = (page: string): Step[] => [
  {
    title: "Name our registry",
    note: "It writes one line in `components.json`. Now the CLI knows where `@glowyx` names live.",
    run: nameRegistry,
  },
  {
    title: "Add the theme and three components",
    note: "`-y -o` lets it replace the button and the colours shadcn has just added. Without them the CLI asks about each.",
    run: "npx shadcn@latest add -y -o @glowyx/theme @glowyx/button @glowyx/aurora @glowyx/gradient-text",
  },
  { title: "Use them", write: page, lang: "tsx", code: copied(readSnippet("hello.tsx")) },
];

/**
 * The ways to set up an app, as the guides print them. They are data so that a script can carry them
 * out as they stand.
 */
export const recipes = {
  "next-package": {
    steps: [
      {
        title: "Create the app",
        run: "npx create-next-app@latest my-app --yes\ncd my-app",
      },
      { title: "Install", run: "npm install glowyx-ui" },
      {
        title: "Replace the stylesheet",
        note: "The one Next.js wrote sets its own `--background` and `--foreground`, so replace all of it. These lines keep its Geist fonts.",
        write: "app/globals.css",
        lang: "css",
        code: `@import "tailwindcss";
@import "glowyx-ui/theme.css";

${darkClasses}

@theme inline {
  --font-sans: var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-geist-mono), ui-monospace, monospace;
}

${pageColours}`,
      },
      {
        title: "Use a component",
        write: "app/page.tsx",
        lang: "tsx",
        code: readSnippet("hello.tsx"),
      },
    ],
    start,
  },
  "next-copy": {
    steps: [
      {
        title: "Create the app",
        note: "This makes a Next.js app with Tailwind CSS, dark mode and a `components.json`. Leave the options off and the CLI asks instead.",
        run: "npx shadcn@latest init -t next -n my-app --base base --preset nova --no-monorepo --yes\ncd my-app",
      },
      ...copySteps("app/page.tsx"),
    ],
    start,
  },
  "vite-package": {
    steps: [
      viteApp,
      { title: "Install", run: "npm install glowyx-ui tailwindcss @tailwindcss/vite" },
      { title: "Add Tailwind to Vite", write: "vite.config.ts", lang: "tsx", code: viteTailwind },
      {
        title: "Replace the stylesheet",
        note: "Vite's own `index.css` sets colours with the same names as ours, `--accent` and `--border`, so replace all of it.",
        write: "src/index.css",
        lang: "css",
        code: `@import "tailwindcss";
@import "glowyx-ui/theme.css";

${darkClasses}

${pageColours}`,
      },
      {
        title: "Use a component",
        write: "src/App.tsx",
        lang: "tsx",
        code: readSnippet("hello.tsx"),
      },
    ],
    start,
  },
  "vite-plain": {
    steps: [
      viteApp,
      { title: "Install", run: "npm install glowyx-ui" },
      {
        title: "Replace the stylesheet",
        note: "`styles.css` holds the theme and every class the components use. It changes nothing else on your page.",
        write: "src/index.css",
        lang: "css",
        code: `@import "glowyx-ui/styles.css";

body {
  margin: 0;
  font-family: system-ui, sans-serif;
  background-color: var(--background);
  color: var(--foreground);
}`,
      },
      {
        title: "Use a component",
        write: "src/App.tsx",
        lang: "tsx",
        code: readSnippet("hello-plain.tsx"),
      },
    ],
    start,
  },
  "vite-copy": {
    steps: [
      {
        title: "Create the app",
        note: "This makes a Vite app with Tailwind CSS, the `@/` alias and a `components.json`. Leave the options off and the CLI asks instead.",
        run: "npx shadcn@latest init -t vite -n my-app --base base --preset nova --no-monorepo --yes\ncd my-app",
      },
      ...copySteps("src/App.tsx"),
    ],
    start,
  },
  "vite-existing": {
    steps: [
      {
        title: "Install Tailwind CSS",
        note: "Skip this if the app has Tailwind CSS v4 already.",
        run: "npm install tailwindcss @tailwindcss/vite",
      },
      {
        title: "Add Tailwind and the alias to Vite",
        note: "If you have a config, keep it and add the `tailwindcss` plugin and the `alias`.",
        write: "vite.config.ts",
        lang: "tsx",
        code: viteAlias,
      },
      {
        title: "Add the alias to TypeScript",
        note: "Inside `compilerOptions`. The CLI stops with “Could not find valid path aliases” without it.",
        insert: "tsconfig.app.json",
        after: '"compilerOptions": {',
        lang: "json",
        code: '"paths": { "@/*": ["./src/*"] },',
      },
      {
        title: "And once more for the CLI",
        note: "At the top of the file. The CLI reads this one.",
        insert: "tsconfig.json",
        after: "{",
        lang: "json",
        code: '"compilerOptions": { "paths": { "@/*": ["./src/*"] } },',
      },
      {
        title: "Replace the stylesheet",
        note: "Vite's own `index.css` sets colours with the same names as ours, `--accent` and `--border`, so replace all of it. In an app of your own, add the import at the top.",
        write: "src/index.css",
        lang: "css",
        code: '@import "tailwindcss";',
      },
      {
        title: "Set up the CLI",
        note: "It writes `components.json`, and shadcn's colours into your stylesheet.",
        run: "npx shadcn@latest init --base base --preset nova --yes",
      },
      ...copySteps("src/App.tsx"),
    ],
    start,
  },
} as const satisfies Record<string, Recipe>;

export type RecipeName = keyof typeof recipes;
