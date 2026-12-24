// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { defaultSettings, fromQuery } from "../../theme/settings";
import { HOME_THEME_KEY, homeScript } from "./home-script";
import { brandAt } from "./lamp-color";

const styleText = () => document.getElementById("glowyx-custom-theme")?.textContent ?? "";
const visit = () => JSON.parse(sessionStorage.getItem(HOME_THEME_KEY) ?? "null");
const teal = { ...defaultSettings, brand: brandAt(190) };

beforeEach(() => {
  vi.resetModules();
  sessionStorage.clear();
  localStorage.clear();
  document.getElementById("glowyx-custom-theme")?.remove();
  document.documentElement.removeAttribute("style");
});

describe("the colour of a visit", () => {
  it("is worn by the page and kept for the visit alone", async () => {
    const { setHomeSettings } = await import("./home-theme");
    await setHomeSettings(teal);
    expect(styleText()).toMatch(/html:root[^{]*\{--/);
    expect(fromQuery(visit().query).brand).toBe(teal.brand);
    expect(visit().t).toBeCloseTo(190 / 359, 3);
    expect(localStorage).toHaveLength(0);
  });

  it("goes when the page is left, and is back on the next arrival", async () => {
    const { enterHome, setHomeSettings } = await import("./home-theme");
    const leave = enterHome();
    await setHomeSettings(teal);
    const worn = styleText();
    leave();
    expect(styleText()).toBe("");
    enterHome();
    expect(styleText()).toBe(worn);
  });

  it("leaves nothing behind once it is ours again", async () => {
    const { resetHomeSettings, setHomeSettings } = await import("./home-theme");
    await setHomeSettings({ ...teal, radius: 0 });
    resetHomeSettings();
    expect(styleText()).toBe("");
    expect(visit()).toBeNull();
  });

  it("starts from the theme that the site wears, and goes back to it", async () => {
    const own = { id: "custom:c=6d28d9", title: "Your theme", css: "html:root{--primary:violet}" };
    localStorage.setItem("glowyx-custom-theme", JSON.stringify(own));
    const { enterHome, resetHomeSettings, setHomeSettings } = await import("./home-theme");
    enterHome();
    await setHomeSettings(teal);
    expect(styleText()).not.toBe(own.css);
    resetHomeSettings();
    expect(styleText()).toBe(own.css);
    // Ours is something else than the site's own then, so it is worn and kept too.
    await setHomeSettings(defaultSettings);
    expect(styleText()).toBe("");
    expect(visit().css).toBe("");
  });

  it("goes with the theme of the whole site once that changes, and not before", async () => {
    const { enterHome, followSite, setHomeSettings } = await import("./home-theme");
    const { clearVisit, showTheme } = await import("../theme/apply");
    showTheme({ id: "theme-a", title: "A", css: "html:root{--primary:red}" });
    enterHome();
    await setHomeSettings(teal);
    followSite();
    expect(visit()).not.toBeNull();
    clearVisit();
    followSite();
    expect(styleText()).toBe("");
    expect(visit()).toBeNull();
  });

  it("takes nothing from a storage that somebody has written in", async () => {
    sessionStorage.setItem(HOME_THEME_KEY, "{");
    const { enterHome } = await import("./home-theme");
    expect(() => enterHome()).not.toThrow();
    expect(styleText()).toBe("");
  });

  it("holds without a storage", async () => {
    const blocked = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const { setHomeSettings } = await import("./home-theme");
    await setHomeSettings(teal);
    expect(styleText()).not.toBe("");
    blocked.mockRestore();
  });
});

describe("the script before the first paint", () => {
  const run = () => new Function(homeScript)();

  it("puts the kept colour on, the lamp where it was, and leaves the fonts of the site", () => {
    sessionStorage.setItem(
      HOME_THEME_KEY,
      JSON.stringify({ query: "?c=0f766e", css: "html:root{--primary:teal}", t: 0.5 }),
    );
    localStorage.setItem("glowyx-custom-fonts", JSON.stringify({ css: "@font-face{}" }));
    run();
    expect(styleText()).toBe("html:root{--primary:teal}@font-face{}");
    expect(document.documentElement.style.getPropertyValue("--t")).toBe("0.5");
  });

  it("changes nothing when nothing is kept, or something broken", () => {
    run();
    sessionStorage.setItem(HOME_THEME_KEY, "{");
    run();
    expect(document.getElementById("glowyx-custom-theme")).toBeNull();
    expect(document.documentElement.getAttribute("style")).toBeNull();
  });

  it("can't close its own element", () => {
    expect(homeScript).not.toContain("</");
  });
});
