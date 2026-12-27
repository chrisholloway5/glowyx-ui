// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Entry } from "./entries";
import { useInstall } from "./install";

const writeText = vi.fn(async () => {});
beforeEach(() => {
  writeText.mockClear();
  vi.stubGlobal("navigator", { clipboard: { writeText }, platform: "Win32" });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const dialog = {
  kind: "hit",
  id: "dialog",
  label: "Dialog",
  href: "/docs/components/dialog/",
  hit: { folder: "components", row: ["dialog", "Dialog"], href: "/docs/components/dialog/" },
} as unknown as Entry;

function Field() {
  const { onKeyDown } = useInstall(dialog);
  return <input aria-label="Search" onKeyDown={onKeyDown} />;
}

it.each([
  ["Latin", { key: "c", code: "KeyC" }],
  ["Russian", { key: "с", code: "KeyC" }],
])("copies the command with Ctrl+C on a %s keyboard", (_, key) => {
  render(<Field />);
  const press = (more = {}) =>
    fireEvent.keyDown(screen.getByLabelText("Search"), { ...key, ...more });
  // `true`: the browser does what it does.
  expect(press()).toBe(true);
  expect(press({ ctrlKey: true, altKey: true })).toBe(true);
  expect(press({ ctrlKey: true, shiftKey: true })).toBe(true);
  expect(writeText).not.toHaveBeenCalled();
  expect(press({ ctrlKey: true })).toBe(false);
  expect(writeText).toHaveBeenCalledWith(
    expect.stringMatching(/shadcn@latest add .*\/dialog\.json$/),
  );
});
