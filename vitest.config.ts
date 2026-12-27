import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { onlyPieces, unitTestsOf } from "./scripts/items/only.ts";

/** These read files and start programs, which takes long when other work shares the machine. */
const patience = { testTimeout: 60_000, hookTimeout: 60_000 };

const only = onlyPieces();

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "ui",
          root: "packages/ui",
          // On a busy machine a test that opens several dialogs takes more than the usual five seconds.
          testTimeout: 20_000,
          environment: "jsdom",
          // All but setImmediate: jsdom itself uses it whenever a <style> is added, which React 18 does for
          // every component that brings one, and it would count among the timers of the component.
          fakeTimers: {
            toFake: [
              "setTimeout",
              "clearTimeout",
              "setInterval",
              "clearInterval",
              "requestAnimationFrame",
              "cancelAnimationFrame",
              "requestIdleCallback",
              "cancelIdleCallback",
              "Date",
              "performance",
              "hrtime",
              "Intl",
              "Temporal",
            ],
          },
          // In this order: React looks for AnimationEvent once, when setup.ts imports it.
          setupFiles: [
            "./test/animation-event.ts",
            "./test/jsdom-frames.ts",
            "./test/setup.ts",
            "./test/server-render.ts",
          ],
          include: only ? unitTestsOf(only) : ["src/**/*.test.{ts,tsx}", "test/**/*.test.{ts,tsx}"],
        },
      },
      {
        test: {
          ...patience,
          name: "scripts",
          root: "scripts",
          environment: "node",
          include: ["**/*.test.ts"],
          exclude: ["**/node_modules/**", "registry/fixture/**"],
        },
      },
      {
        // The docs import the package by name; tests use its source, so no build is needed first.
        resolve: {
          alias: [
            {
              find: /^glowyx-ui$/,
              replacement: fileURLToPath(new URL("./packages/ui/src/index.ts", import.meta.url)),
            },
            {
              find: /^glowyx-ui\/([\w-]+)$/,
              replacement: `${fileURLToPath(new URL("./packages/ui/src/components/ui/", import.meta.url))}$1.tsx`,
            },
          ],
        },
        test: {
          ...patience,
          name: "docs",
          root: "apps/docs",
          environment: "node",
          include: ["src/**/*.test.{ts,tsx}"],
          // They do nothing in a test without a page.
          setupFiles: [
            "../../packages/ui/test/jsdom-frames.ts",
            "../../packages/ui/test/wait-longer.ts",
          ],
          // Some of the site's files read lists that this writes.
          globalSetup: "../../scripts/docs/write-pages.ts",
        },
      },
      {
        // Rules for every input, tried on inputs that nobody thought of (packages/ui/test/fuzz/fuzz.ts).
        test: {
          name: "fuzz",
          environment: "node",
          include: ["packages/ui/test/fuzz/*.fuzz.ts", "scripts/**/*.fuzz.ts"],
          // Long enough to make what it found as short as it gets.
          testTimeout: 300_000 + Number(process.env.FUZZ_SECONDS ?? 0) * 1000,
        },
      },
    ],
  },
});
