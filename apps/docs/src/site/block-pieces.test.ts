import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { bringsMain, fillsWindow } from "./block-pieces";

const section = (id: string) => [
  { code: readFileSync(join(import.meta.dirname, "..", "blocks", id, `${id}.tsx`), "utf8") },
];

it("knows a section that is as high as the window, and none that only is so at least", () => {
  expect(fillsWindow(section("ai-chat"))).toBe(true);
  expect(fillsWindow(section("figures-row"))).toBe(false);
  expect(fillsWindow([{ code: '<div className="min-h-dvh" />' }])).toBe(false);
});

it("knows the frame of an app by the main part of the page that it brings along", () => {
  expect(bringsMain(section("shell-sidebar"))).toBe(true);
  expect(bringsMain(section("figures-row"))).toBe(false);
  // A shell without one leaves it to the page.
  expect(bringsMain([{ code: "<AppShell><AppShellHeader /></AppShell>" }])).toBe(false);
});
