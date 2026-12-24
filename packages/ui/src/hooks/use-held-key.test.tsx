import { act, fireEvent, renderHook } from "@testing-library/react";
import { type RefObject, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type UseHeldKeyOptions, useHeldKey } from "./use-held-key.js";

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

const onMac = () => vi.spyOn(navigator, "platform", "get").mockReturnValue("MacIntel");
const shift = { key: "Shift", code: "ShiftLeft" };
const space = { key: " ", code: "Space" };
const command = { key: "Meta", code: "MetaLeft" };

type Props = UseHeldKeyOptions & { name: string };
function start(name: string, options: UseHeldKeyOptions = {}) {
  let renders = 0;
  const hook = renderHook(
    ({ name, ...options }: Props) => {
      renders += 1;
      return useHeldKey(name, options);
    },
    { initialProps: { name, ...options } },
  );
  return {
    ...hook,
    get held() {
      return hook.result.current;
    },
    get renders() {
      return renders;
    },
  };
}
const down = (init: KeyboardEventInit, on: Element = document.body) => fireEvent.keyDown(on, init);
const up = (init: KeyboardEventInit, on: Element = document.body) => fireEvent.keyUp(on, init);
const move = (init: MouseEventInit = {}) =>
  act(
    () =>
      void document.body.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, ...init })),
  );
const add = <E extends HTMLElement>(tag: string) =>
  document.body.appendChild(document.createElement(tag)) as unknown as E;

const Server = () => <p>{String(useHeldKey("mod"))}</p>;

describe("useHeldKey", () => {
  it("is true while the key is held, and renders nothing for its repeats", () => {
    const hook = start("shift");
    expect(hook.held).toBe(false);
    down({ ...shift, shiftKey: true });
    expect(hook.held).toBe(true);
    const { renders } = hook;
    for (let i = 0; i < 5; i++) down({ ...shift, shiftKey: true, repeat: true });
    expect(hook.renders).toBe(renders);
    up(shift);
    expect(hook.held).toBe(false);
  });

  it("takes left and right for one, until both are up", () => {
    const hook = start("shift");
    down({ ...shift, shiftKey: true });
    down({ key: "Shift", code: "ShiftRight", shiftKey: true });
    up({ ...shift, shiftKey: true });
    expect(hook.held).toBe(true);
    up({ key: "Shift", code: "ShiftRight" });
    expect(hook.held).toBe(false);
  });

  it("lets go when the window loses the focus, the tab is hidden or the browser's menu opens", () => {
    const hook = start("space");
    down(space);
    act(() => void window.dispatchEvent(new Event("blur")));
    expect(hook.held).toBe(false);

    down(space);
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(hook.held).toBe(false);
    hidden.mockRestore();

    down(space);
    // A field of the page that loses the focus is no window.
    fireEvent.blur(add("button"));
    const own = add("div");
    own.addEventListener("contextmenu", (event) => event.preventDefault());
    fireEvent.contextMenu(own);
    expect(hook.held).toBe(true);
    fireEvent.contextMenu(document.body);
    expect(hook.held).toBe(false);
  });

  it("mends a wrong state at the next move of the pointer, both ways", () => {
    const hook = start("alt");
    down({ key: "Alt", code: "AltLeft", altKey: true });
    move();
    expect(hook.held).toBe(false);
    move({ altKey: true });
    expect(hook.held).toBe(true);
  });

  it("doesn't take a pinch on a trackpad for Ctrl", () => {
    const hook = start("ctrl");
    // Browsers send it as a turn of the wheel with Ctrl.
    fireEvent.wheel(document.body, { ctrlKey: true });
    expect(hook.held).toBe(false);
  });

  it("lets go of a key on a Mac when Command comes up, whichever was first", () => {
    onMac();
    const hook = start("d");
    down({ ...command, metaKey: true });
    down({ key: "d", code: "KeyD", metaKey: true });
    expect(hook.held).toBe(true);
    up(command);
    expect(hook.held).toBe(false);

    down({ key: "d", code: "KeyD" });
    down({ ...command, metaKey: true });
    expect(hook.held).toBe(true);
    // Its keyup was swallowed as well.
    move();
    expect(hook.held).toBe(false);
  });

  it("knows mod on both systems", () => {
    const elsewhere = start("mod");
    down({ key: "Control", code: "ControlLeft", ctrlKey: true });
    expect(elsewhere.held).toBe(true);
    elsewhere.unmount();
    onMac();
    const mac = start("mod");
    down({ key: "Control", code: "ControlLeft", ctrlKey: true });
    expect(mac.held).toBe(false);
    down({ ...command, metaKey: true });
    expect(mac.held).toBe(true);
  });

  it("doesn't take AltGr for Alt", () => {
    const hook = start("alt");
    down({ key: "@", code: "KeyQ", altKey: true, ctrlKey: true, modifierAltGraph: true });
    expect(hook.held).toBe(false);
  });

  it("knows a key by its place when it comes up, and with other keys held", () => {
    const hook = start("1");
    down({ key: "!", code: "Digit1", shiftKey: true });
    expect(hook.held).toBe(true);
    up(shift);
    expect(hook.held).toBe(true);
    up({ key: "1", code: "Digit1" });
    expect(hook.held).toBe(false);
  });

  it("leaves what is typed in a field alone, but not a modifier", () => {
    const field = add("input");
    const key = start("space");
    const modifier = start("shift");
    down(space, field);
    expect(key.held).toBe(false);
    down({ ...shift, shiftKey: true }, field);
    expect(modifier.held).toBe(true);
    key.rerender({ name: "space", inFields: true });
    down(space, field);
    expect(key.held).toBe(true);
  });

  it("counts only while the focus is in the target", () => {
    const target: RefObject<HTMLElement> = { current: add("div") };
    target.current.innerHTML = "<button>A</button><button>B</button>";
    const [first, second] = target.current.querySelectorAll("button");
    const outside = add("button");
    const onChange = vi.fn();
    const hook = start("shift", { target, onChange });
    act(() => outside.focus());
    down({ ...shift, shiftKey: true }, outside);
    expect(hook.held).toBe(false);
    act(() => first?.focus());
    expect(hook.held).toBe(true);
    act(() => second?.focus());
    expect(onChange.mock.calls).toEqual([[true]]);
    act(() => second?.blur());
    expect(hook.held).toBe(false);
  });

  it("tells each change once, and lets go when it is switched off or taken away", () => {
    const onChange = vi.fn();
    const hook = start("shift", { onChange });
    down({ ...shift, shiftKey: true });
    hook.rerender({ name: "shift", onChange, enabled: false });
    expect(hook.held).toBe(false);
    expect(onChange.mock.calls).toEqual([[true], [false]]);
    hook.rerender({ name: "shift", onChange });
    expect(hook.held).toBe(false);
    down({ ...shift, shiftKey: true });
    hook.unmount();
    expect(onChange.mock.calls).toEqual([[true], [false], [true], [false]]);
  });

  it("hears a key whose event is stopped on its way, and prevents nothing", () => {
    const hook = start("space");
    const box = add("div");
    box.addEventListener("keydown", (event) => event.stopPropagation());
    expect(down(space, box)).toBe(true);
    expect(hook.held).toBe(true);
  });

  it("is false on a server, and says nothing at the start in StrictMode", () => {
    expect(renderToString(<Server />)).toBe("<p>false</p>");
    const onChange = vi.fn();
    renderHook(() => useHeldKey("shift", { onChange }), { wrapper: StrictMode });
    expect(onChange).not.toHaveBeenCalled();
  });
});
