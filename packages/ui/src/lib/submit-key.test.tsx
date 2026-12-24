import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { isSubmitKey, type SubmitOn } from "./submit-key.js";

const press = (init: KeyboardEventInit = {}) =>
  new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, cancelable: true, ...init });

const both: SubmitOn[] = ["enter", "mod-enter"];

describe("isSubmitKey", () => {
  it("sends with Enter alone, unless that makes a new line", () => {
    expect(isSubmitKey(press())).toBe(true);
    expect(isSubmitKey(press(), "enter")).toBe(true);
    expect(isSubmitKey(press(), "mod-enter")).toBe(false);
    expect(isSubmitKey(press({ code: "NumpadEnter" }))).toBe(true);
  });

  it.each(both)("sends with Ctrl or Cmd, and with neither Shift nor Alt, for %s", (submitOn) => {
    expect(isSubmitKey(press({ ctrlKey: true }), submitOn)).toBe(true);
    expect(isSubmitKey(press({ metaKey: true }), submitOn)).toBe(true);
    for (const other of [
      { shiftKey: true },
      { altKey: true },
      { ctrlKey: true, shiftKey: true },
      // AltGr, on Windows.
      { ctrlKey: true, altKey: true },
    ]) {
      expect(isSubmitKey(press(other), submitOn), JSON.stringify(other)).toBe(false);
    }
  });

  it.each(both)("doesn't send while a word is composed, for %s", (submitOn) => {
    for (const mod of [{}, { ctrlKey: true }]) {
      expect(isSubmitKey(press({ ...mod, isComposing: true }), submitOn)).toBe(false);
      // Safari: the word is done, and this is still the key that confirmed it.
      expect(isSubmitKey(press({ ...mod, keyCode: 229 }), submitOn)).toBe(false);
    }
  });

  it("sends once for a key that is held, and not at all when somebody else took the press", () => {
    expect(isSubmitKey(press({ repeat: true }))).toBe(false);
    const taken = press();
    taken.preventDefault();
    expect(isSubmitKey(taken)).toBe(false);
  });

  it("takes no other key", () => {
    expect(isSubmitKey(press({ key: "a", keyCode: 65, ctrlKey: true }))).toBe(false);
    expect(isSubmitKey(press({ key: "Process", keyCode: 229 }))).toBe(false);
  });

  it("reads React's events, where the composing stands in the native one", () => {
    const said: boolean[] = [];
    render(<textarea aria-label="Message" onKeyDown={(event) => said.push(isSubmitKey(event))} />);
    const box = screen.getByRole("textbox");
    fireEvent.keyDown(box, { key: "Enter", keyCode: 13 });
    fireEvent.keyDown(box, { key: "Enter", keyCode: 13, isComposing: true });
    const taken = createEvent.keyDown(box, { key: "Enter", keyCode: 13 });
    taken.preventDefault();
    fireEvent(box, taken);
    expect(said).toEqual([true, false, false]);
  });
});
