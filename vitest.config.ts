import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "ui",
          root: "packages/ui",
          environment: "jsdom",
          // In this order: React looks for AnimationEvent once, when setup.ts imports it.
          setupFiles: ["./test/animation-event.ts", "./test/setup.ts"],
          include: ["src/**/*.test.{ts,tsx}", "test/**/*.test.{ts,tsx}"],
        },
      },
      {
        test: {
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
          alias: {
            "glowyx-ui": fileURLToPath(new URL("./packages/ui/src/index.ts", import.meta.url)),
          },
        },
        test: {
          name: "docs",
          root: "apps/docs",
          environment: "node",
          include: ["src/**/*.test.{ts,tsx}"],
        },
      },
    ],
  },
});
