// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { themeVersion } from "../../generated/theme-version";
import { FONTS_KEY, STYLE_ID, THEME_KEY } from "./keys";

const volcano = { id: "theme-volcano", title: "Volcano", css: "html:root{--primary:red}" };
const root = document.documentElement;
const worn = () => document.getElementById(STYLE_ID)?.textContent;
const kept = (key: string) => JSON.parse(localStorage.getItem(key) ?? "null");
const files: Record<string, string> = {
  "/themes/theme-volcano.css": "/* Volcano */html:root{--primary:red}",
  "/fonts/font-onest.css": '@font-face{font-family:"Onest Variable";src:url(/a.woff2)}',
  "/fonts/font-lora.css": '@font-face{font-family:"Lora Variable";src:url(/b.woff2)}',
};
const asked: string[] = [];

/** What it keeps in memory is for one visit, so each test has a visit of its own. */
const visit = () => {
  vi.resetModules();
  return import("./apply");
};

beforeEach(() => {
  asked.length = 0;
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("fetch", async (path: string) => {
    asked.push(path);
    const text = files[path];
    return new Response(text ?? "", { status: text === undefined ? 404 : 200 });
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  document.getElementById(STYLE_ID)?.remove();
  document.body.replaceChildren();
  root.removeAttribute("data-theme");
});

describe("the visitor's theme", () => {
  it("is worn, kept for every page and taken off again", async () => {
    const { showTheme } = await visit();
    expect(showTheme(volcano)).toBe(true);
    expect(worn()).toBe(volcano.css);
    expect(root.lastElementChild?.id).toBe(STYLE_ID);
    expect(root.dataset.theme).toBe("custom");
    expect(kept(THEME_KEY)).toEqual({ ...volcano, v: themeVersion });
    showTheme({ ...volcano, css: "html:root{--primary:blue}" });
    expect(document.querySelectorAll(`#${STYLE_ID}`)).toHaveLength(1);
    showTheme(null);
    expect(worn()).toBeUndefined();
    expect(root.dataset.theme).toBeUndefined();
    expect(localStorage).toHaveLength(0);
  });

  it("is none when it is our own", async () => {
    const { ownTheme, showTheme } = await visit();
    showTheme(volcano);
    showTheme(ownTheme);
    expect(localStorage).toHaveLength(0);
    expect(worn()).toBeUndefined();
  });

  it("comes back after another one has been tried on", async () => {
    const { previewTheme, showTheme, ownTheme } = await visit();
    showTheme(volcano);
    previewTheme({ ...volcano, css: "html{}" });
    expect(worn()).toBe("html{}");
    expect(kept(THEME_KEY).css).toBe(volcano.css);
    previewTheme(ownTheme);
    expect(worn()).toBeUndefined();
    previewTheme(null);
    expect(worn()).toBe(volcano.css);
  });

  it("reaches the frames in the page, and a frame that comes later", async () => {
    const { dressFrame, previewTheme, showTheme } = await visit();
    const frame = document.body.appendChild(document.createElement("iframe"));
    const inside = () => frame.contentDocument?.getElementById(STYLE_ID)?.textContent;
    showTheme(volcano);
    expect(inside()).toBe(volcano.css);
    previewTheme({ ...volcano, css: "html{}" });
    expect(inside()).toBe("html{}");
    const late = document.body.appendChild(document.createElement("iframe"));
    dressFrame(late);
    expect(late.contentDocument?.getElementById(STYLE_ID)?.textContent).toBe("html{}");
  });

  it("holds for the visit alone when the browser stores nothing", async () => {
    for (const method of ["getItem", "setItem", "removeItem"] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new Error("blocked");
      });
    }
    const { keptIn, showTheme } = await visit();
    expect(showTheme(volcano)).toBe(false);
    expect(worn()).toBe(volcano.css);
    expect(keptIn("theme")?.id).toBe("theme-volcano");
  });

  it("isn't made of what it can't read", async () => {
    for (const text of ["{", "null", "3", '{"css":""}', '{"css":"html{}","id":4,"title":"x"}']) {
      localStorage.setItem(THEME_KEY, text);
      const { keptIn } = await visit();
      expect(keptIn("theme"), text).toBeNull();
    }
  });

  it("follows what another tab does", async () => {
    const { useVisitTheme } = await visit();
    const { result, unmount } = renderHook(() => useVisitTheme()?.id);
    expect(result.current).toBeUndefined();
    localStorage.setItem(THEME_KEY, JSON.stringify(volcano));
    act(() => void dispatchEvent(new StorageEvent("storage", { key: THEME_KEY })));
    expect(result.current).toBe("theme-volcano");
    expect(worn()).toBe(volcano.css);
    unmount();
  });
});

describe("what is fetched", () => {
  it("is a theme with its title, once for a visit", async () => {
    const { loadTheme } = await visit();
    expect(await loadTheme("theme-volcano")).toEqual(volcano);
    await loadTheme("theme-volcano");
    expect(asked).toEqual(["/themes/theme-volcano.css"]);
  });

  it("is asked for again after a failure", async () => {
    const { loadTheme, NotHere } = await visit();
    await expect(loadTheme("theme-gone")).rejects.toBeInstanceOf(NotHere);
    await expect(loadTheme("theme-gone")).rejects.toThrow();
    expect(asked).toHaveLength(2);
    await expect(loadTheme("../secret")).rejects.toThrow();
    expect(asked).toHaveLength(2);
  });

  it("sets the site in a font, beside the theme", async () => {
    const { clearVisit, showFonts, showTheme } = await visit();
    showTheme(volcano);
    await showFonts("font-onest");
    expect(worn()).toMatch(/^html:root\{--primary:red\}@font-face\{font-family:"Onest Variable"/);
    expect(worn()).toContain("html:root body,html:root .font-sans");
    expect(kept(FONTS_KEY)).toMatchObject({ id: "font-onest", title: "Onest" });
    await showFonts(null);
    expect(worn()).toBe(volcano.css);
    clearVisit();
    expect(localStorage).toHaveLength(0);
  });

  it("is the font that was pressed last", async () => {
    const { showFonts } = await visit();
    await Promise.all([showFonts("font-onest"), showFonts("font-lora")]);
    expect(kept(FONTS_KEY).id).toBe("font-lora");
  });
});

describe("a theme from before", () => {
  const old = (id: string) =>
    localStorage.setItem(THEME_KEY, JSON.stringify({ ...volcano, id, css: "old{}", v: "older" }));

  it("is made anew when the themes have changed", async () => {
    old("theme-volcano");
    const { renewKept } = await visit();
    await renewKept();
    expect(kept(THEME_KEY)).toEqual({ ...volcano, v: themeVersion });
    asked.length = 0;
    await renewKept();
    expect(asked).toEqual([]);
  });

  it("is made anew from its colour when it was made here", async () => {
    old("custom:c=e6ff00");
    const { renewKept } = await visit();
    await renewKept();
    expect(kept(THEME_KEY).id).toBe("custom:c=e6ff00");
    expect(kept(THEME_KEY).css).toContain("--primary:oklch(0.489 0.1 89.1)");
  });

  it("goes when it is gone, and stays when nobody can say", async () => {
    old("theme-gone");
    await (await visit()).renewKept();
    expect(localStorage).toHaveLength(0);
    old("theme-volcano");
    vi.stubGlobal("fetch", async () => {
      throw new TypeError("offline");
    });
    await (await visit()).renewKept();
    expect(kept(THEME_KEY).css).toBe("old{}");
  });
});
