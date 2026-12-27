import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseGamepadOptions, useGamepad } from "./use-gamepad.js";

// jsdom has no Gamepad API, so the test stands in for the browser's own list. Only what the hook
// reads is here.
interface FakePad {
  index: number;
  id: string;
  buttons: { pressed: boolean; touched: boolean; value: number }[];
  axes: number[];
}

let there: FakePad[] = [];
const getGamepads = vi.fn((): FakePad[] => [...there]);
Object.defineProperty(navigator, "getGamepads", { configurable: true, value: getGamepads });

const show = (...pads: FakePad[]) => {
  there = pads;
};

function pad({
  index = 0,
  id = "Controller (Vendor: 0000)",
  buttons = [],
  axes = [],
}: {
  index?: number;
  id?: string;
  buttons?: readonly boolean[];
  axes?: readonly number[];
} = {}): FakePad {
  return {
    index,
    id,
    buttons: buttons.map((pressed) => ({ pressed, touched: pressed, value: pressed ? 1 : 0 })),
    axes: [...axes],
  };
}

/** Lets one frame come. */
const frame = () => act(() => void vi.advanceTimersByTime(20));

/**
 * Lets the frames come until the hook has read once. The first frame after a controller appears only
 * starts the reading, so this gives it room; a frame that reads the same thing changes nothing.
 */
const read = () => {
  frame();
  frame();
};

function start(options: UseGamepadOptions = {}) {
  let renders = 0;
  const hook = renderHook(
    (props: UseGamepadOptions) => {
      renders += 1;
      return useGamepad(props);
    },
    { initialProps: options },
  );
  return {
    ...hook,
    get pads() {
      return hook.result.current.pads;
    },
    get renders() {
      return renders;
    },
  };
}

const connect = () => act(() => window.dispatchEvent(new Event("gamepadconnected")));
const disconnect = () => act(() => window.dispatchEvent(new Event("gamepaddisconnected")));
const hide = () => {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
};
const showPage = () => {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
};

const Server = () => <p>{useGamepad().pads.length}</p>;

beforeEach(() => {
  show();
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  show();
  document.body.replaceChildren();
});

describe("useGamepad", () => {
  it("has no controllers while none is there, and none on a server", () => {
    const hook = start();
    expect(hook.pads).toEqual([]);
    expect(renderToString(<Server />)).toBe("<p>0</p>");
  });

  it("shows a controller that comes and lets it go when it goes", () => {
    const hook = start();
    show(pad({ id: "One" }));
    connect();
    expect(hook.pads).toEqual([{ index: 0, id: "One", buttons: [], values: [], axes: [] }]);

    show(pad({ id: "One" }), pad({ index: 1, id: "Two" }));
    connect();
    expect(hook.pads.map((state) => state.id)).toEqual(["One", "Two"]);

    show(pad({ index: 1, id: "Two" }));
    disconnect();
    expect(hook.pads.map((state) => state.id)).toEqual(["Two"]);
  });

  it("takes a controller that was there before the page loaded", () => {
    show(pad({ id: "One" }));
    const hook = start();
    expect(hook.pads).toEqual([{ index: 0, id: "One", buttons: [], values: [], axes: [] }]);
  });

  it("tells a press and a release once each, and nothing between", () => {
    const onPress = vi.fn();
    const onRelease = vi.fn();
    const hook = start({ onPress, onRelease });
    show(pad({ buttons: [false, false] }));
    connect();
    expect(onPress).not.toHaveBeenCalled();

    show(pad({ buttons: [true, false] }));
    read();
    expect(onPress.mock.calls.map(([button]) => button)).toEqual([0]);
    expect(hook.pads[0]?.buttons).toEqual([true, false]);

    read();
    expect(onPress).toHaveBeenCalledTimes(1);

    show(pad({ buttons: [true, true] }));
    read();
    expect(onPress.mock.calls.map(([button]) => button)).toEqual([0, 1]);

    show(pad({ buttons: [false, true] }));
    read();
    expect(onRelease.mock.calls.map(([button]) => button)).toEqual([0]);
    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it("takes a button that is held since before for no press, when a component comes", () => {
    show(pad({ buttons: [true, false] }));
    const [onPress, onRelease] = [vi.fn(), vi.fn()];
    const hook = start({ onPress, onRelease });
    expect(hook.pads[0]?.buttons).toEqual([true, false]);
    read();
    expect(onPress).not.toHaveBeenCalled();

    show(pad({ buttons: [false, false] }));
    read();
    expect(onRelease).toHaveBeenCalledTimes(1);
    show(pad({ buttons: [true, false] }));
    read();
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("tells the other buttons too when the handler throws at the first", () => {
    const reported = vi.fn();
    vi.stubGlobal("reportError", reported);
    const onPress = vi.fn((button: number) => {
      if (button === 0) throw new Error("The app is wrong.");
    });
    start({ onPress });
    show(pad({ buttons: [true, true] }));
    connect();
    expect(onPress.mock.calls.map(([button]) => button)).toEqual([0, 1]);
    expect(reported).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it("keeps the page when onRelease throws as the page is hidden", () => {
    const reported = vi.fn();
    vi.stubGlobal("reportError", reported);
    const wrong = () => {
      throw new Error("The app is wrong.");
    };
    const hook = start({ onRelease: wrong });
    show(pad({ buttons: [true] }));
    connect();
    hide();
    expect(hook.pads[0]?.buttons).toEqual([false]);
    expect(reported).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it("renders nothing while nothing moves", () => {
    const hook = start();
    show(pad({ buttons: [true] }));
    connect();
    read();
    const { renders } = hook;
    for (let i = 0; i < 5; i++) frame();
    expect(hook.renders).toBe(renders);
    expect(hook.pads[0]?.buttons).toEqual([true]);
  });

  it("begins at 0 where the dead zone ends, and takes a new dead zone at the next frame", () => {
    const hook = start();
    show(pad({ axes: [0.1, -0.9, 0.126] }));
    connect();
    expect(hook.pads[0]?.axes).toEqual([0, -0.88, 0]);

    hook.rerender({ deadZone: 0.5 });
    read();
    expect(hook.pads[0]?.axes).toEqual([0, -0.8, 0]);

    hook.rerender({ deadZone: 0 });
    read();
    expect(hook.pads[0]?.axes).toEqual([0.1, -0.9, 0.13]);

    hook.rerender({ deadZone: 1 });
    read();
    expect(hook.pads[0]?.axes).toEqual([0, 0, 0]);
  });

  it("releases what was down and reads no frames while the page is hidden", () => {
    const onRelease = vi.fn();
    const hook = start({ onRelease });
    show(pad({ id: "One", buttons: [true] }));
    connect();
    expect(hook.pads[0]?.buttons).toEqual([true]);

    hide();
    expect(hook.pads[0]?.buttons).toEqual([false]);
    expect(onRelease.mock.calls.map(([button]) => button)).toEqual([0]);

    // Nothing is read while it stays hidden.
    show(pad({ id: "Another", buttons: [false] }));
    frame();
    expect(hook.pads[0]?.id).toBe("One");
    expect(onRelease).toHaveBeenCalledTimes(1);

    showPage();
    read();
    expect(hook.pads[0]?.id).toBe("Another");
  });

  it("reads no frames while no controller is there", () => {
    const hook = start();
    frame();
    expect(hook.pads).toEqual([]);

    // A controller that comes without an event stays unseen until one comes.
    show(pad({ id: "One" }));
    frame();
    expect(hook.pads).toEqual([]);

    connect();
    expect(hook.pads.map((state) => state.id)).toEqual(["One"]);
  });

  it("releases the buttons of a controller that goes, and of one that comes back as another", () => {
    const onPress = vi.fn();
    const onRelease = vi.fn();
    const hook = start({ onPress, onRelease });
    show(pad({ id: "One", buttons: [true] }));
    connect();
    expect(onPress.mock.calls.map(([, state]) => state.id)).toEqual(["One"]);

    // The same number with another id is a new controller.
    show(pad({ id: "Two", buttons: [true] }));
    read();
    expect(onRelease.mock.calls.map(([, state]) => state.id)).toEqual(["One"]);
    expect(onPress.mock.calls.map(([, state]) => state.id)).toEqual(["One", "Two"]);

    show();
    disconnect();
    expect(onRelease.mock.calls.map(([, state]) => state.id)).toEqual(["One", "Two"]);
    expect(hook.pads).toEqual([]);
  });

  it("takes a frame that throws for no controllers, and goes on", () => {
    const onPress = vi.fn();
    const hook = start({ onPress });
    show(pad({ buttons: [true] }));
    connect();
    expect(onPress).toHaveBeenCalledTimes(1);

    getGamepads.mockImplementationOnce(() => {
      throw new Error("The controller went away.");
    });
    read();
    expect(hook.pads).toEqual([]);

    connect();
    expect(hook.pads).toHaveLength(1);
    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it("says how far a trigger is pressed", () => {
    const hook = start();
    const trigger = pad({ buttons: [false] });
    trigger.buttons = [{ pressed: false, touched: true, value: 0.333 }];
    show(trigger);
    connect();
    expect(hook.pads[0]?.values).toEqual([0.33]);
  });

  it("goes on after a handler that throws, and doesn't hide the error", () => {
    const reported = vi.fn();
    vi.stubGlobal("reportError", reported);
    const onPress = vi.fn(() => {
      throw new Error("The app is wrong.");
    });
    const hook = start({ onPress });
    show(pad({ buttons: [false] }));
    connect();
    show(pad({ buttons: [true] }));
    read();
    expect(reported).toHaveBeenCalledExactlyOnceWith(new Error("The app is wrong."));
    expect(hook.pads[0]?.buttons).toEqual([true]);
    show(pad({ buttons: [false] }));
    read();
    expect(hook.pads[0]?.buttons).toEqual([false]);
    expect(onPress).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it("leaves nothing behind when it goes", () => {
    const hook = start();
    show(pad({ buttons: [true] }));
    connect();
    read();
    const { renders } = hook;

    hook.unmount();
    show(pad({ id: "Another", buttons: [false] }));
    frame();
    connect();
    expect(hook.renders).toBe(renders);
  });

  it("works in StrictMode, where the effects run twice", () => {
    const onPress = vi.fn();
    renderHook((props: UseGamepadOptions) => useGamepad(props), {
      initialProps: { onPress },
      wrapper: StrictMode,
    });
    show(pad({ buttons: [true] }));
    connect();
    expect(onPress).toHaveBeenCalledTimes(1);
    read();
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
