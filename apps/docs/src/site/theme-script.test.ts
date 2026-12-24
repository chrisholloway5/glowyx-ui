// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { themeScript } from "./theme-script";

const root = document.documentElement;
let systemIsDark = false;
const run = () => new Function(themeScript)();

beforeEach(() => {
  systemIsDark = false;
  vi.stubGlobal("matchMedia", () => ({ matches: systemIsDark }));
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  root.className = "";
  root.removeAttribute("style");
  root.removeAttribute("data-motion");
});

it("takes the kept mode, or else the system's", () => {
  systemIsDark = true;
  run();
  expect(root.classList.contains("dark")).toBe(true);
  localStorage.setItem("glowyx-theme", "light");
  run();
  expect(root.classList.contains("dark")).toBe(false);
  expect(root.style.colorScheme).toBe("light");
});

it("starts nothing when motion is paused", () => {
  run();
  expect(root.dataset.motion).toBeUndefined();
  localStorage.setItem("glowyx-motion", "off");
  run();
  expect(root.dataset.motion).toBe("off");
});

it("takes over what another tab does, and leaves what moves where it is", () => {
  run();
  localStorage.setItem("glowyx-motion", "off");
  localStorage.setItem("glowyx-wireframe", "on");
  dispatchEvent(new StorageEvent("storage"));
  expect(root.dataset.motion).toBe("paused");
  expect(root.classList.contains("wireframe")).toBe(true);
  localStorage.setItem("glowyx-motion", "on");
  dispatchEvent(new StorageEvent("storage"));
  expect(root.dataset.motion).toBeUndefined();
});

it("follows the system when storage is blocked", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  systemIsDark = true;
  run();
  expect(root.classList.contains("dark")).toBe(true);
});

it("can stand in a page", () => {
  expect(themeScript).not.toContain("</");
  expect(themeScript.length).toBeLessThan(1500);
});
