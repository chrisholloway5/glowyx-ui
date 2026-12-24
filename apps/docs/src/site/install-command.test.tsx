// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CommandWords, InstallCommand } from "./install-command";
import { inManager, MANAGER_KEY } from "./package-manager";

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  dispatchEvent(new StorageEvent("storage", { key: null }));
  vi.unstubAllGlobals();
});

it("says a command as each program wants it", () => {
  const add = "npm install glowyx-ui lucide-react";
  const run = "npx shadcn@latest add https://x.dev/r/button.json";
  expect(inManager(add, "npm")).toBe(add);
  expect(inManager(add, "pnpm")).toBe("pnpm add glowyx-ui lucide-react");
  expect(inManager(add, "yarn")).toBe("yarn add glowyx-ui lucide-react");
  expect(inManager(add, "bun")).toBe("bun add glowyx-ui lucide-react");
  expect(inManager(run, "npm")).toBe(run);
  expect(inManager(run, "pnpm")).toBe("pnpm dlx shadcn@latest add https://x.dev/r/button.json");
  expect(inManager(run, "bun")).toBe("bunx --bun shadcn@latest add https://x.dev/r/button.json");
});

it("changes every command of the page with one choice, and keeps it", () => {
  render(
    <>
      <InstallCommand command="npm install glowyx-ui" what="the npm command" choice />
      <InstallCommand command="npx shadcn@latest add x" what="the CLI command" />
      <CommandWords command="npm run dev" />
    </>,
  );
  const text = () => [...document.querySelectorAll("code")].map((code) => code.textContent);
  expect(text()).toEqual(["npm install glowyx-ui", "npx shadcn@latest add x", "npm run dev"]);
  fireEvent.click(screen.getByRole("button", { name: "pnpm" }));
  expect(text()).toEqual(["pnpm add glowyx-ui", "pnpm dlx shadcn@latest add x", "pnpm run dev"]);
  expect(screen.getByRole("button", { name: "Copy the pnpm command" })).toBeTruthy();
  expect(localStorage.getItem(MANAGER_KEY)).toBe("pnpm");
  // Pressed again, it stays.
  fireEvent.click(screen.getByRole("button", { name: "pnpm" }));
  expect(screen.getByRole("button", { name: "pnpm" }).ariaPressed).toBe("true");
  expect(text()[0]).toBe("pnpm add glowyx-ui");
});

it("follows a choice made in another tab, and knows nothing it can't run", () => {
  render(<InstallCommand command="npm install glowyx-ui" what="the npm command" />);
  const say = (value: string) =>
    act(() => {
      localStorage.setItem(MANAGER_KEY, value);
      dispatchEvent(new StorageEvent("storage", { key: MANAGER_KEY }));
    });
  say("bun");
  expect(document.querySelector("code")?.textContent).toBe("bun add glowyx-ui");
  say("cargo");
  expect(document.querySelector("code")?.textContent).toBe("npm install glowyx-ui");
});
