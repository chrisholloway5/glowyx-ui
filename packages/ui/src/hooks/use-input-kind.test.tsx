import { act, fireEvent, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let use: typeof import("./use-input-kind.js");
let added: string[] = [];
const stop: (() => void)[] = [];

beforeEach(async () => {
  // It listens for as long as the page lives, so each test takes a page of its own.
  vi.resetModules();
  use = await import("./use-input-kind.js");
  added = [];
  const original = window.addEventListener;
  vi.spyOn(window, "addEventListener").mockImplementation(
    (type: string, listener: unknown, options?: unknown) => {
      if (/^(key|pointer|click)/.test(type)) {
        added.push(type);
        stop.push(() => window.removeEventListener(type, listener as () => void, true));
      }
      original.call(window, type, listener as () => void, options as undefined);
    },
  );
});
afterEach(() => {
  for (const end of stop.splice(0)) end();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

const pointer = (type: string, pointerType: string, screenX = 0) => {
  const event = new MouseEvent(type, { bubbles: true, screenX });
  Object.defineProperty(event, "pointerType", { value: pointerType });
  act(() => void document.body.dispatchEvent(event));
};
const key = (key: string, on: Element = document.body, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(on, { key, ...init });
const add = (tag: string) => document.body.appendChild(document.createElement(tag));
const start = () => renderHook(() => use.useInputKind()).result;

const Server = () => <p>{use.useInputKind() ?? "nothing"}</p>;

describe("useInputKind", () => {
  it("knows nothing until the first sign, then what was used last", () => {
    const result = start();
    expect(result.current).toBeUndefined();
    key("Tab");
    expect(result.current).toBe("keyboard");
    for (const kind of ["touch", "mouse", "pen"]) {
      pointer("pointerdown", kind);
      expect(result.current).toBe(kind);
      expect(use.getInputKind()).toBe(kind);
    }
    pointer("pointerdown", "");
    expect(result.current).toBe("pen");
  });

  it("stays with touch through the mouse events that browsers send after it", () => {
    const result = start();
    pointer("pointerdown", "touch");
    pointer("pointerup", "touch");
    for (const type of ["mousemove", "mousedown", "mouseup", "click"]) {
      act(
        () => void document.body.dispatchEvent(new MouseEvent(type, { bubbles: true, detail: 1 })),
      );
    }
    expect(result.current).toBe("touch");
  });

  it("counts a mouse only from 4 pixels on", () => {
    const result = start();
    key("Tab");
    pointer("pointermove", "mouse", 500);
    pointer("pointermove", "mouse", 503);
    expect(result.current).toBe("keyboard");
    // A second knock, after another key, begins at 0.
    key("Tab");
    pointer("pointermove", "mouse", 506);
    pointer("pointermove", "mouse", 509);
    expect(result.current).toBe("keyboard");
    pointer("pointermove", "mouse", 510);
    expect(result.current).toBe("mouse");
  });

  it("doesn't take writing for the keyboard, but Tab, Escape and shortcuts", () => {
    const result = start();
    const field = add("textarea");
    const writes = (name: string, init?: KeyboardEventInit) => {
      pointer("pointerdown", "mouse");
      key(name, field, init);
      return result.current === "mouse";
    };
    for (const name of ["a", " ", "Enter", "ArrowLeft", "Shift", "Unidentified"]) {
      expect(writes(name), name).toBe(true);
    }
    expect(writes("@", { ctrlKey: true, altKey: true, modifierAltGraph: true })).toBe(true);
    expect(writes("Process", { keyCode: 229 })).toBe(true);
    expect(writes("Tab")).toBe(false);
    expect(writes("Escape")).toBe(false);
    expect(writes("s", { ctrlKey: true })).toBe(false);
  });

  it("counts any key outside a field, but no modifier alone", () => {
    const result = start();
    key("Shift");
    key("Meta");
    expect(result.current).toBeUndefined();
    key("ArrowDown");
    expect(result.current).toBe("keyboard");
    pointer("pointerdown", "mouse");
    key("j");
    expect(result.current).toBe("keyboard");
  });

  it("leaves a press by a script alone", () => {
    const result = start();
    act(() => add("button").click());
    expect(result.current).toBeUndefined();
  });

  it("listens once for many components, and renders only at a change", () => {
    let renders = 0;
    const probe = () => {
      renders += 1;
      return use.useInputKind();
    };
    for (let i = 0; i < 20; i++) renderHook(probe);
    expect(added).toHaveLength(new Set(added).size);
    expect(added.length).toBeGreaterThan(3);
    key("Tab");
    expect(renders).toBe(40);
    key("Tab");
    pointer("pointermove", "mouse", 1);
    expect(renders).toBe(40);
  });

  it("answers in the first handler that asks, without a component", () => {
    const answers: unknown[] = [];
    const button = add("button");
    button.addEventListener("keydown", () => answers.push(use.getInputKind()));
    expect(added).toEqual([]);
    key("Enter", button);
    expect(answers).toEqual(["keyboard"]);
  });

  it("knows a tap by its click, when that is the first it hears of", () => {
    let answer: unknown;
    const box = add("div");
    box.addEventListener("click", () => {
      answer = use.getInputKind();
    });
    const click = new MouseEvent("click", { bubbles: true });
    Object.defineProperty(click, "pointerType", { value: "touch" });
    box.dispatchEvent(click);
    expect(answer).toBe("touch");
  });

  it("goes on listening while nobody shows it, so that a later hint is right", () => {
    renderHook(() => use.useInputKind()).unmount();
    pointer("pointerdown", "touch");
    expect(start().current).toBe("touch");
  });

  it("is undefined on a server", () => {
    use.getInputKind();
    key("Tab");
    expect(renderToString(<Server />)).toBe("<p>nothing</p>");
  });
});
