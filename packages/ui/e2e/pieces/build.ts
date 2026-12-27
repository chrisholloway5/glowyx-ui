import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import tailwindcss from "@tailwindcss/postcss";
import { type Alias, build, type InlineConfig, type Plugin } from "vite";
import { reactAlias } from "../react.ts";

const here = import.meta.dirname;
export const repo = resolve(here, "..", "..", "..", "..");

/**
 * Where the app is built to, a folder that is emptied first. A run that shares its worktree with another
 * names a folder of its own. An empty name counts as none: it would be the folder the run started in.
 */
export const appDir = resolve(
  process.env.PIECES_DIR || join(repo, "node_modules", ".cache", "glowyx", "pieces"),
);

const examples =
  /\/(apps\/docs\/src\/(examples|variants|blocks|stages)\/.+|e2e\/pieces\/faults\/[^/]+)\.tsx$/;

/** Compiles the examples' files, and no others, with the JSX runtime that marks what they write. */
const markExamples: Plugin = {
  name: "mark-examples",
  enforce: "pre",
  transform: {
    filter: { id: examples },
    handler: (code) => `/** @jsxImportSource pieces */\n${code}`,
  },
};

/** What the browser's app and the check in Node share: development code, from the built package. */
export function shared(): InlineConfig {
  if (!existsSync(join(repo, "packages", "ui", "dist", "styles.css"))) {
    throw new Error("packages/ui/dist isn't there: run npm run build first");
  }
  return {
    configFile: false,
    logLevel: "error",
    mode: "development",
    define: { "process.env.NODE_ENV": JSON.stringify("development") },
    oxc: { jsx: { runtime: "automatic", development: true } },
    plugins: [markExamples],
    resolve: {
      alias: [
        {
          find: /^pieces\/jsx-(dev-)?runtime$/,
          replacement: join(here, "app", "jsx", "jsx-dev-runtime.ts"),
        },
      ],
      dedupe: ["react", "react-dom"],
    },
  };
}

/** Builds the app that shows every example, block and variant, one page at a time. */
export async function buildApp(outDir = appDir): Promise<void> {
  const base = shared();
  await build({
    ...base,
    resolve: {
      ...base.resolve,
      alias: [...((base.resolve?.alias as Alias[]) ?? []), ...reactAlias],
    },
    root: join(here, "app"),
    base: "./",
    css: { postcss: { plugins: [tailwindcss({ optimize: false })] } },
    build: {
      outDir,
      emptyOutDir: true,
      minify: false,
      modulePreload: false,
      // Never into the script: it is one picture or font for each file that has one.
      assetsInlineLimit: 0,
      chunkSizeWarningLimit: Number.POSITIVE_INFINITY,
      rolldownOptions: { checks: { moduleLevelDirective: false } },
    },
  });
}

/** Whether the package has the wireframe mode. */
export const hasWireframe = (): boolean =>
  /\.wireframe\b/.test(
    readFileSync(join(repo, "packages", "ui", "src", "styles", "tokens.css"), "utf8"),
  );

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await buildApp();
