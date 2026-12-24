import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  settingsFromCookie,
  ThemeScript,
  type ThemeScriptOptions,
  themeScript,
} from "./theme-script.js";
import { themeClasses } from "./theme-settings.js";

const root = document.documentElement;
let deviceIsDark = false;

/** What the script makes of `<html>`, which had these classes. */
function run(options?: ThemeScriptOptions, before = "") {
  root.className = before;
  new Function(themeScript(options))();
  return root.className;
}

function store(mode: string | null, settings?: unknown) {
  if (mode !== null) localStorage.setItem("theme", mode);
  if (settings !== undefined) {
    localStorage.setItem(
      "theme-settings",
      typeof settings === "string" ? settings : JSON.stringify(settings),
    );
  }
}

beforeEach(() => {
  deviceIsDark = false;
  vi.stubGlobal("matchMedia", () => ({ matches: deviceIsDark }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  root.removeAttribute("class");
  root.removeAttribute("style");
});

describe("themeScript", () => {
  it("follows the device until somebody chooses", () => {
    expect(run()).toBe("light");
    deviceIsDark = true;
    expect(run()).toBe("dark");
    expect(root.style.colorScheme).toBe("dark");
    store("light");
    expect(run()).toBe("light");
    store("system");
    expect(run({ defaultMode: "light" })).toBe("dark");
  });

  it("puts the stored settings over the defaults", () => {
    const options: ThemeScriptOptions = {
      allowed: { theme: ["ink", "forest"] },
      defaultMode: "dark",
      defaultSettings: { theme: "ink", density: "compact", wireframe: true },
    };
    expect(run(options)).toBe("dark theme-ink density-compact wireframe");
    store(null, { theme: "forest", wireframe: false, signals: true });
    expect(run(options)).toBe("dark theme-forest density-compact signals-clear");
  });

  it("gives no class to a stored name that isn't allowed", () => {
    store("dusk", { theme: "ink", brand: "beige", density: ["compact"], signals: "true" });
    expect(run()).toBe("light");
    store(null, { density: "compact", brand: "red" });
    expect(run({ allowed: { density: [], brand: ["red"] } })).toBe("light brand-red");
    for (const broken of ["null", "7", '"x"', "[]", "{", ""]) {
      store(null, broken);
      expect(run()).toBe("light");
    }
  });

  it("takes off a class of the same setting that the server wrote, and leaves the rest", () => {
    store("dark", { theme: "forest" });
    const options: ThemeScriptOptions = { allowed: { theme: ["ink", "forest"] } };
    expect(run(options, "font-sans light theme-ink density-touch")).toBe(
      "font-sans density-touch dark theme-forest",
    );
  });

  it("gives the default when the storage throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    expect(run({ defaultMode: "dark", defaultSettings: { corners: "pill" } })).toBe(
      "dark corners-pill",
    );
  });

  it("holds a forced mode and still reads the settings", () => {
    store("light", { corners: "square" });
    expect(run({ forcedMode: "dark" })).toBe("dark corners-square");
  });

  it("reads nothing with no storage", () => {
    store("dark", { corners: "square" });
    expect(run({ storage: "none" })).toBe("light");
  });

  it("can't be ended by an option", () => {
    const evil = '</script><script>alert("x")</script><!--';
    const text = themeScript({
      storageKey: evil,
      defaultSettings: { theme: evil },
      allowed: { theme: [evil] },
    });
    expect(text).not.toContain("<");
    localStorage.setItem(evil, "dark");
    expect(run({ storageKey: evil })).toBe("dark");
  });

  it("is small, and the same for the same options in another order", () => {
    const one = themeScript({ allowed: { theme: ["ink"], brand: ["red"] }, storageKey: "look" });
    const other = themeScript({ storageKey: "look", allowed: { brand: ["red"], theme: ["ink"] } });
    const hash = (text: string) => createHash("sha256").update(text).digest("base64");
    expect(hash(one)).toBe(hash(other));
    // With every name of every setting in it.
    expect(gzipSync(themeScript()).length).toBeLessThan(900);
  });
});

describe("a cookie", () => {
  const options: ThemeScriptOptions = {
    storage: "cookie",
    storageKey: "my look(1).x",
    allowed: { theme: ["ink", "forest"] },
    defaultSettings: { theme: "ink" },
  };
  const cookies = (mode: string, settings: unknown) =>
    `a=1; ${encodeURIComponent("my look(1).x")}=${mode}; ${encodeURIComponent("my look(1).x-settings")}=${encodeURIComponent(JSON.stringify(settings))}; z=2`;

  it.each([
    ["what was chosen", cookies("dark", { theme: "forest", density: "compact" })],
    ["what isn't allowed", cookies("dusk", { theme: "x y", density: 3 })],
    ["another cookie", "theme=dark"],
  ])("gives the server the classes that the script gives: %s", (_, header) => {
    vi.spyOn(document, "cookie", "get").mockReturnValue(header);
    const { mode, settings } = settingsFromCookie(header, options);
    const classes = themeClasses({ mode: mode === "system" ? "light" : mode, ...settings });
    expect(run(options).split(" ").sort()).toEqual(classes.split(" ").sort());
  });

  it("answers with the defaults without a header", () => {
    expect(settingsFromCookie(null)).toEqual({ mode: "system", settings: {} });
    expect(settingsFromCookie(undefined, { ...options, forcedMode: "dark" })).toEqual({
      mode: "dark",
      settings: { theme: "ink" },
    });
  });
});

it("is a script element with the nonce", () => {
  const html = renderToStaticMarkup(<ThemeScript nonce="abc" storageKey="look" />);
  expect(html).toBe(`<script nonce="abc">${themeScript({ storageKey: "look" })}</script>`);
});
