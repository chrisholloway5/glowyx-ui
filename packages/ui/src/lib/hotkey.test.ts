import { afterEach, describe, expect, it, vi } from "vitest";
import {
  hotkeyAria,
  hotkeyParts,
  isApple,
  isEditable,
  matchesHotkey,
  parseHotkey,
} from "./hotkey.js";

type System = "mac" | "windows";
const platforms = { mac: "MacIntel", windows: "Win32" };
const on = (system: System) => vi.stubGlobal("navigator", { platform: platforms[system] });

interface Press extends KeyboardEventInit {
  altGraph?: boolean;
}

/** `press("S", "KeyS", { shiftKey: true })`: what is typed, and where. */
function press(key: string, code: string, { altGraph = false, ...init }: Press = {}) {
  return new KeyboardEvent("keydown", { key, code, modifierAltGraph: altGraph, ...init });
}
const ctrl = { ctrlKey: true };
const cmd = { metaKey: true };
const shift = { shiftKey: true };
const option = { altKey: true };

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  document.body.replaceChildren();
});

describe("parseHotkey", () => {
  const none = { ctrl: false, meta: false, alt: false, shift: false, mod: false };
  it.each([
    ["mod+shift+p", { ...none, mod: true, shift: true, key: "p" }],
    ["Control + Option + Cmd + K", { ...none, ctrl: true, alt: true, meta: true, key: "k" }],
    ["?", { ...none, key: "?" }],
    ["esc", { ...none, key: "escape" }],
    ["shift+up", { ...none, shift: true, key: "arrowup" }],
    ["space", { ...none, key: " " }],
    ["mod+plus", { ...none, mod: true, key: "+" }],
    ["mod++", { ...none, mod: true, key: "+" }],
    ["+", { ...none, key: "+" }],
    ["mod+code:KeyS", { ...none, mod: true, key: "code:KeyS" }],
    ["f12", { ...none, key: "f12" }],
    ["é", { ...none, key: "é" }],
  ])("takes %s apart", (keys, expected) => {
    expect(parseHotkey(keys)).toEqual(expected);
  });

  it.each(["mod+entr", "super+k", "f25", "", "mod+", "g then h", "constructor", "constructor+k"])(
    'throws on "%s" in development, and matches nothing in production',
    (keys) => {
      expect(() => parseHotkey(keys)).toThrow(`the shortcut "${keys}"`);
      vi.stubEnv("NODE_ENV", "production");
      expect(() => parseHotkey(keys)).not.toThrow();
      for (const key of ["", "k", "h"]) {
        expect(matchesHotkey(press(key, ""), keys), key).toBe(false);
      }
    },
  );

  it("says what is missing after a modifier", () => {
    expect(() => parseHotkey("mod+shift")).toThrow("needs a key after it");
  });
});

describe("matchesHotkey", () => {
  it("mod is Command on a Mac and Ctrl elsewhere, never both", () => {
    on("mac");
    expect(matchesHotkey(press("k", "KeyK", cmd), "mod+k")).toBe(true);
    expect(matchesHotkey(press("k", "KeyK", ctrl), "mod+k")).toBe(false);
    expect(matchesHotkey(press("k", "KeyK", { ...cmd, ...ctrl }), "mod+k")).toBe(false);
    on("windows");
    expect(matchesHotkey(press("k", "KeyK", ctrl), "mod+k")).toBe(true);
    expect(matchesHotkey(press("k", "KeyK", cmd), "mod+k")).toBe(false);
  });

  it.each<[string, System, KeyboardEvent, string, boolean]>([
    ["Ctrl+A on a French keyboard", "windows", press("a", "KeyQ", ctrl), "ctrl+a", true],
    ["the place of the A on a French one", "windows", press("q", "KeyA", ctrl), "ctrl+a", false],
    ["the S of a Russian keyboard", "windows", press("ы", "KeyS", ctrl), "mod+s", true],
    ["another key of a Russian keyboard", "windows", press("в", "KeyD", ctrl), "mod+s", false],
    ["Option+S on a Mac", "mac", press("ß", "KeyS", option), "alt+s", true],
    ["Option+S for plain s", "mac", press("ß", "KeyS", option), "s", false],
    ["Option+N, which begins a tilde", "mac", press("Dead", "KeyN", option), "alt+n", true],
    ["a dead key", "windows", press("Dead", "Quote"), "'", false],
    ["Caps Lock", "windows", press("K", "KeyK", ctrl), "mod+k", true],
    ["a modifier too many", "windows", press("K", "KeyK", { ...ctrl, ...shift }), "mod+k", false],
    ["a modifier too few", "windows", press("k", "KeyK", ctrl), "mod+shift+k", false],
    ["? with Shift", "windows", press("?", "Slash", shift), "?", true],
    ["? without Shift", "windows", press("?", "KeyM"), "?", true],
    ["? for shift+?", "windows", press("?", "Slash", shift), "shift+?", true],
    ["Shift+1 on an American keyboard", "windows", press("!", "Digit1", shift), "shift+1", true],
    ["Shift+1 for 1", "windows", press("!", "Digit1", shift), "1", false],
    ["the 1 of a French keyboard", "windows", press("&", "Digit1", ctrl), "mod+1", true],
    ["the 1 of the number pad", "windows", press("1", "Numpad1", ctrl), "mod+1", true],
    ["Shift+comma", "windows", press("<", "Comma", { ...ctrl, ...shift }), "mod+shift+,", true],
    ["a comma for Shift+comma", "windows", press(",", "Comma", ctrl), "mod+shift+,", false],
    [
      "the / of a German keyboard",
      "windows",
      press("/", "Digit7", { ...ctrl, ...shift }),
      "mod+/",
      true,
    ],
    ["an arrow", "windows", press("ArrowUp", "ArrowUp", shift), "shift+up", true],
    [
      "an arrow with Shift for one without",
      "windows",
      press("ArrowUp", "ArrowUp", shift),
      "up",
      false,
    ],
    ["Space", "windows", press(" ", "Space"), "space", true],
    ["a place", "windows", press("o", "KeyS"), "code:KeyS", true],
    ["another place", "windows", press("s", "KeyO"), "code:KeyS", false],
  ])("%s", (_, system, event, keys, expected) => {
    on(system);
    expect(matchesHotkey(event, keys)).toBe(expected);
  });

  it("a sign that AltGr wrote is no shortcut", () => {
    on("windows");
    const both = { ctrlKey: true, altKey: true, altGraph: true };
    for (const keys of ["q", "ctrl+alt+q", "mod+q", "@", "ctrl+alt+@"]) {
      expect(matchesHotkey(press("@", "KeyQ", both), keys), keys).toBe(false);
    }
    // Linux tells of AltGr alone.
    expect(matchesHotkey(press("@", "KeyQ", { altGraph: true }), "@")).toBe(false);
    // Ctrl and Alt really held, which Firefox calls AltGraph as well.
    expect(matchesHotkey(press("k", "KeyK", both), "ctrl+alt+k")).toBe(true);
  });

  it("nothing matches while a word is composed", () => {
    on("windows");
    expect(matchesHotkey(press("Enter", "Enter", { isComposing: true }), "enter")).toBe(false);
    expect(matchesHotkey(press("Enter", "Enter", { keyCode: 229 }), "enter")).toBe(false);
    const { key, code, keyCode, ctrlKey, metaKey, altKey, shiftKey } = press("Enter", "Enter");
    const react = { key, code, keyCode, ctrlKey, metaKey, altKey, shiftKey };
    const getModifierState = () => false;
    const nativeEvent = { isComposing: true };
    expect(matchesHotkey({ ...react, getModifierState, nativeEvent }, "enter")).toBe(false);
    expect(matchesHotkey({ ...react, getModifierState }, "enter")).toBe(true);
  });

  it("survives the keydown without a key that filling in a form sends", () => {
    expect(matchesHotkey(new Event("keydown") as KeyboardEvent, "k")).toBe(false);
  });

  it("takes a shortcut that was parsed before", () => {
    on("windows");
    expect(matchesHotkey(press("k", "KeyK", ctrl), parseHotkey("mod+k"))).toBe(true);
  });
});

describe("hotkeyParts", () => {
  it.each([
    ["mod+shift+p", ["⌘", "⇧", "P"], ["Ctrl", "Shift", "P"]],
    ["ctrl+alt+del", ["⌃", "⌥", "⌦"], ["Ctrl", "Alt", "Del"]],
    ["enter", ["↩"], ["Enter"]],
    ["shift+up", ["⇧", "↑"], ["Shift", "↑"]],
    ["mod+space", ["⌘", "Space"], ["Ctrl", "Space"]],
    ["mod+plus", ["⌘", "+"], ["Ctrl", "+"]],
    ["code:KeyS", ["S"], ["S"]],
    ["f5", ["F5"], ["F5"]],
    ["ß", ["ß"], ["ß"]],
  ])("writes %s", (keys, apple, other) => {
    expect(hotkeyParts(keys, "apple")).toEqual(apple);
    expect(hotkeyParts(keys, "other")).toEqual(other);
  });

  it("asks the browser for the platform, and writes Ctrl on a server", () => {
    on("mac");
    expect(hotkeyParts("mod+k")).toEqual(["⌘", "K"]);
    vi.stubGlobal("navigator", undefined);
    expect(isApple()).toBe(false);
    expect(hotkeyParts("mod+k")).toEqual(["Ctrl", "K"]);
  });
});

describe("hotkeyAria", () => {
  it.each([
    ["mod+shift+p", "Meta+Shift+P Control+Shift+P"],
    ["ctrl+alt+k", "Control+Alt+K"],
    ["mod+space", "Meta+Space Control+Space"],
    ["pageup", "PageUp"],
    ["mod+plus", "Meta+Plus Control+Plus"],
    ["?", "?"],
  ])("writes %s as %s", (keys, expected) => {
    expect(hotkeyAria(keys)).toBe(expected);
  });
});

describe("isEditable", () => {
  it.each([
    ["<input>", true],
    ['<input type="search">', true],
    ['<input type="date">', true],
    ['<input type="checkbox">', false],
    ['<input type="range">', false],
    ["<textarea></textarea>", true],
    ["<select></select>", true],
    ["<button></button>", false],
    ["<div></div>", false],
  ])("%s: %s", (html, expected) => {
    document.body.innerHTML = html;
    expect(isEditable(document.body.firstElementChild)).toBe(expected);
  });

  it("knows editable text", () => {
    const div = document.createElement("div");
    // jsdom doesn't know isContentEditable.
    Object.defineProperty(div, "isContentEditable", { value: true });
    expect(isEditable(div)).toBe(true);
  });

  it("looks into a shadow root for the field with the focus", () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = "<button></button><input>";
    root.querySelector("button")?.focus();
    expect(isEditable(host)).toBe(false);
    root.querySelector("input")?.focus();
    expect(isEditable(host)).toBe(true);
  });

  it("says no to the document, the window and nothing", () => {
    expect([document, window, null].map(isEditable)).toEqual([false, false, false]);
  });
});
