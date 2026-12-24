import { describe, expect, it } from "vitest";
import { recipes, type Step } from "../content/recipes";
import { inManager, type Manager } from "./package-manager";

const inAll = (command: string) =>
  (["pnpm", "yarn", "bun"] as Manager[]).map((manager) => inManager(command, manager));

describe("A command in another package manager", () => {
  it("installs", () => {
    expect(inAll("npm install glowyx-ui tailwindcss")).toEqual([
      "pnpm add glowyx-ui tailwindcss",
      "yarn add glowyx-ui tailwindcss",
      "bun add glowyx-ui tailwindcss",
    ]);
  });

  it("runs a package's command, and a script", () => {
    expect(inAll("npx shadcn@latest add @glowyx/button")).toEqual([
      "pnpm dlx shadcn@latest add @glowyx/button",
      "yarn dlx shadcn@latest add @glowyx/button",
      "bunx --bun shadcn@latest add @glowyx/button",
    ]);
    expect(inAll("npm run dev")).toEqual(["pnpm run dev", "yarn run dev", "bun run dev"]);
  });

  // As the pages of Next.js and Vite write them.
  it("creates an app, and leaves the line after it alone", () => {
    expect(inAll("npx create-next-app@latest my-app --yes\ncd my-app")).toEqual([
      "pnpm create next-app@latest my-app --yes\ncd my-app",
      "yarn create next-app@latest my-app --yes\ncd my-app",
      "bun create next-app@latest my-app --yes\ncd my-app",
    ]);
    expect(inAll("npm create vite@latest my-app -- --template react-ts\ncd my-app")).toEqual([
      "pnpm create vite my-app --template react-ts\ncd my-app",
      "yarn create vite my-app --template react-ts\ncd my-app",
      "bun create vite my-app --template react-ts\ncd my-app",
    ]);
  });

  it("has words for every step of the guides, and npm's are as they were", () => {
    const steps = Object.values(recipes).flatMap((recipe): readonly Step[] => recipe.steps);
    const commands = steps.flatMap((step) => ("run" in step ? [step.run] : []));
    expect(commands.length).toBeGreaterThan(10);
    for (const command of commands) {
      expect(inManager(command, "npm")).toBe(command);
      for (const other of inAll(command)) expect(other).not.toMatch(/^np[mx]\b/m);
    }
  });
});
