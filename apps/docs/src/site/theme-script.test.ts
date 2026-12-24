// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { FONTS_KEY, STYLE_ID, THEME_KEY } from "./theme/keys";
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
  root.removeAttribute("data-theme");
  worn()?.remove();
});

const worn = () => document.getElementById(STYLE_ID);
const keep = (key: string, css: string) => localStorage.setItem(key, JSON.stringify({ css }));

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

it("wears a kept theme, and kept fonts over it", () => {
  keep(FONTS_KEY, "body{font-family:Lora}");
  keep(THEME_KEY, "html:root{--primary:red}");
  run();
  expect(worn()?.textContent).toBe("html:root{--primary:red}body{font-family:Lora}");
  expect(worn()?.parentElement).toBe(root);
  expect(root.dataset.theme).toBe("custom");
});

it("shows our own theme when what is kept can't be read", () => {
  localStorage.setItem(THEME_KEY, "{broken");
  localStorage.setItem(FONTS_KEY, "null");
  localStorage.setItem("glowyx-theme", "dark");
  run();
  expect(worn()).toBeNull();
  expect(root.dataset.theme).toBeUndefined();
  expect(root.classList.contains("dark")).toBe(true);
});

it("never reads what is kept as HTML", () => {
  keep(THEME_KEY, "</style><img src=x>");
  run();
  expect(document.querySelector("img")).toBeNull();
});

it("takes a theme over from another tab, and leaves one that is tried on alone", () => {
  run();
  keep(THEME_KEY, "html:root{--primary:red}");
  dispatchEvent(new StorageEvent("storage", { key: THEME_KEY }));
  expect(worn()?.textContent).toContain("red");
  const style = worn();
  if (style) style.textContent = "html:root{--primary:blue}";
  dispatchEvent(new StorageEvent("storage", { key: "glowyx-theme" }));
  expect(worn()?.textContent).toContain("blue");
  localStorage.clear();
  dispatchEvent(new StorageEvent("storage"));
  expect(worn()).toBeNull();
});

it("can stand in a page", () => {
  expect(themeScript).not.toContain("</");
  expect(themeScript.length).toBeLessThan(1500);
});
