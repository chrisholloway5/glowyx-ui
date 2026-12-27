import { act, renderHook } from "@testing-library/react";
import { useRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { setReducedMotion } from "../../test/observers.js";
import { type KeyframesResult, useKeyframes } from "./use-keyframes.js";
import { MotionScopeContext } from "./use-motion-scope.js";

/** A stand-in for the animation of the browser, whose end the test decides. */
interface Fake {
  animation: Animation;
  finish(): void;
  cancel: ReturnType<typeof vi.fn>;
  commitStyles: ReturnType<typeof vi.fn>;
}

function makeFake(): Fake {
  let resolveFinished!: () => void;
  let rejectFinished!: (reason: unknown) => void;
  const finished = new Promise<void>((resolve, reject) => {
    resolveFinished = resolve;
    rejectFinished = reject;
  });
  const cancel = vi.fn(() => rejectFinished(new Error("Aborted")));
  const commitStyles = vi.fn();
  const animation = { finished, cancel, commitStyles } as unknown as Animation;
  return { animation, cancel, commitStyles, finish: resolveFinished };
}

/** Puts `element.animate` in place of the one jsdom has not, and gives back every animation. */
function installAnimate() {
  const animations: Fake[] = [];
  const animate = vi.fn(() => {
    const fake = makeFake();
    animations.push(fake);
    return fake.animation;
  });
  const original = Element.prototype.animate;
  Element.prototype.animate = animate as unknown as typeof Element.prototype.animate;
  return {
    animate,
    animations,
    restore: () => {
      Element.prototype.animate = original;
    },
  };
}

/** Lets the promises of the hook run, so that an answer that has come is seen. */
async function flush() {
  await act(async () => {});
}

function setup(options?: Parameters<typeof useKeyframes>[1]) {
  const element = document.createElement("div");
  const ref = { current: element };
  const hook = renderHook(() => useKeyframes(ref, options));
  return { element, ref, hook };
}

const SHAKE: Keyframe[] = [
  { transform: "translateX(0)" },
  { transform: "translateX(-6px)" },
  { transform: "translateX(0)" },
];

describe("useKeyframes", () => {
  it("plays on the element with the options of the hook and those of the call, and says so meanwhile", async () => {
    const env = installAnimate();
    const { element, hook } = setup({ duration: 200, easing: "linear" });
    try {
      const results: KeyframesResult[] = [];
      act(() => {
        void hook.result.current.play(SHAKE, { duration: 500 }).then((r) => results.push(r));
      });
      expect(env.animate).toHaveBeenCalledWith(SHAKE, { duration: 500, easing: "linear" });
      expect(hook.result.current.playing).toBe(true);
      expect(results).toEqual([]);

      await act(async () => {
        env.animations[0]?.finish();
      });
      expect(results).toEqual(["finished"]);
      expect(hook.result.current.playing).toBe(false);
      expect(element.style.transform).toBe("");
    } finally {
      env.restore();
    }
  });

  it("writes the end down and lets the animation go when the end has to stay", async () => {
    const env = installAnimate();
    const { hook } = setup();
    try {
      const results: KeyframesResult[] = [];
      act(() => {
        void hook.result.current
          .play([{ backgroundColor: "white" }, { backgroundColor: "red" }], { fill: "forwards" })
          .then((r) => results.push(r));
      });
      await act(async () => {
        env.animations[0]?.finish();
      });
      expect(results).toEqual(["finished"]);
      expect(env.animations[0]?.commitStyles).toHaveBeenCalledTimes(1);
      // A filled animation wins over CSS for ever, so it is let go once the end is written down.
      expect(env.animations[0]?.cancel).toHaveBeenCalledTimes(1);
      expect(hook.result.current.playing).toBe(false);
    } finally {
      env.restore();
    }
  });

  it("takes the element back to how CSS has it when a new play replaces the one before", async () => {
    const env = installAnimate();
    const { hook } = setup();
    try {
      const results: KeyframesResult[] = [];
      act(() => {
        void hook.result.current.play(SHAKE).then((r) => results.push(r));
      });
      act(() => {
        void hook.result.current.play(SHAKE).then((r) => results.push(r));
      });
      await flush();
      expect(results).toEqual(["canceled"]);
      expect(env.animations[0]?.cancel).toHaveBeenCalledTimes(1);
      expect(hook.result.current.playing).toBe(true);

      await act(async () => {
        env.animations[1]?.finish();
      });
      expect(results).toEqual(["canceled", "finished"]);
      expect(hook.result.current.playing).toBe(false);
    } finally {
      env.restore();
    }
  });

  it("is skipped at once when overlap is ignore and one is still going", async () => {
    const env = installAnimate();
    const { hook } = setup({ overlap: "ignore" });
    try {
      const results: KeyframesResult[] = [];
      act(() => {
        void hook.result.current.play(SHAKE).then((r) => results.push(r));
      });
      expect(await hook.result.current.play(SHAKE)).toBe("skipped");
      await flush();
      expect(results).toEqual([]);
      expect(env.animate).toHaveBeenCalledTimes(1);
      expect(hook.result.current.playing).toBe(true);
    } finally {
      env.restore();
    }
  });

  it("lets the end of the old one leave the new one alone", async () => {
    const env = installAnimate();
    const { hook } = setup();
    try {
      const results: KeyframesResult[] = [];
      act(() => {
        void hook.result.current.play(SHAKE).then((r) => results.push(r));
      });
      act(() => {
        void hook.result.current.play(SHAKE).then((r) => results.push(r));
      });
      // The browser may still tell the old animation that it ended, after the new one began.
      await act(async () => {
        env.animations[0]?.finish();
      });
      expect(results).toEqual(["canceled"]);
      expect(hook.result.current.playing).toBe(true);
      expect(env.animations[1]?.cancel).not.toHaveBeenCalled();

      await act(async () => {
        env.animations[1]?.finish();
      });
      expect(results).toEqual(["canceled", "finished"]);
    } finally {
      env.restore();
    }
  });

  it("plays until it is taken away when the movement goes on for ever", async () => {
    const env = installAnimate();
    const { hook } = setup();
    try {
      const results: KeyframesResult[] = [];
      act(() => {
        void hook.result.current.play(SHAKE, { iterations: Infinity }).then((r) => results.push(r));
      });
      expect(env.animate).toHaveBeenCalledWith(SHAKE, {
        duration: 300,
        easing: "ease-out",
        iterations: Infinity,
      });
      expect(hook.result.current.playing).toBe(true);
      act(() => hook.result.current.cancel());
      await flush();
      expect(results).toEqual(["canceled"]);
      expect(hook.result.current.playing).toBe(false);
    } finally {
      env.restore();
    }
  });

  it("does nothing and says skipped with reduced motion", async () => {
    const env = installAnimate();
    setReducedMotion(true);
    const { hook } = setup();
    try {
      expect(await hook.result.current.play(SHAKE)).toBe("skipped");
      expect(env.animate).not.toHaveBeenCalled();
      expect(hook.result.current.playing).toBe(false);
    } finally {
      env.restore();
    }
  });

  it("does nothing and says skipped inside a scope that is paused", async () => {
    const env = installAnimate();
    const hook = renderHook(() => useKeyframes({ current: document.createElement("div") }), {
      wrapper: ({ children }) => (
        <MotionScopeContext.Provider value={{ paused: true, setPaused: () => {} }}>
          {children}
        </MotionScopeContext.Provider>
      ),
    });
    try {
      expect(await hook.result.current.play(SHAKE)).toBe("skipped");
      expect(env.animate).not.toHaveBeenCalled();
    } finally {
      env.restore();
    }
  });

  it("writes the end down even with reduced motion when the end has to stay", async () => {
    const env = installAnimate();
    setReducedMotion(true);
    const { hook } = setup();
    try {
      const results: KeyframesResult[] = [];
      act(() => {
        void hook.result.current
          .play([{ backgroundColor: "white" }, { backgroundColor: "red" }], { fill: "both" })
          .then((r) => results.push(r));
      });
      expect(env.animate).toHaveBeenCalledWith(
        [{ backgroundColor: "white" }, { backgroundColor: "red" }],
        { delay: 0, duration: 0, easing: "ease-out", fill: "both" },
      );
      await act(async () => {
        env.animations[0]?.finish();
      });
      expect(results).toEqual(["finished"]);
      expect(env.animations[0]?.commitStyles).toHaveBeenCalledTimes(1);
    } finally {
      env.restore();
    }
  });

  it("goes on to its end at once when motion is switched off in the middle", async () => {
    const env = installAnimate();
    const { hook } = setup();
    try {
      const results: KeyframesResult[] = [];
      act(() => {
        void hook.result.current.play(SHAKE).then((r) => results.push(r));
      });
      const first = env.animations[0];
      Object.assign(first?.animation ?? {}, { finish: first?.finish });
      await act(async () => setReducedMotion(true));
      expect(results).toEqual(["finished"]);

      await act(async () => setReducedMotion(false));
      act(() => {
        void hook.result.current.play(SHAKE, { iterations: Infinity }).then((r) => results.push(r));
      });
      // One without an end throws, as the browser's does.
      await act(async () => setReducedMotion(true));
      expect(results).toEqual(["finished", "canceled"]);
    } finally {
      env.restore();
    }
  });

  it("says skipped where there is no element and where the browser cannot animate", async () => {
    const { hook } = setup();
    expect(await hook.result.current.play(SHAKE)).toBe("skipped");

    const env = installAnimate();
    try {
      const empty = renderHook(() => useKeyframes({ current: null }));
      expect(await empty.result.current.play(SHAKE)).toBe("skipped");
      expect(env.animate).not.toHaveBeenCalled();
    } finally {
      env.restore();
    }
  });

  it("throws the fault of the app to the caller of play", async () => {
    const original = Element.prototype.animate;
    Element.prototype.animate = vi.fn(() => {
      throw new TypeError("keyframes are wrong");
    }) as unknown as typeof Element.prototype.animate;
    const { hook } = setup();
    try {
      await expect(hook.result.current.play(SHAKE)).rejects.toThrow("keyframes are wrong");
      expect(hook.result.current.playing).toBe(false);
    } finally {
      Element.prototype.animate = original;
    }
  });

  it("settles the promise with canceled when cancel comes", async () => {
    const env = installAnimate();
    const { hook } = setup();
    try {
      const results: KeyframesResult[] = [];
      act(() => {
        void hook.result.current.play(SHAKE).then((r) => results.push(r));
      });
      act(() => hook.result.current.cancel());
      await flush();
      expect(results).toEqual(["canceled"]);
      expect(env.animations[0]?.cancel).toHaveBeenCalledTimes(1);
      expect(hook.result.current.playing).toBe(false);

      // A second cancel changes nothing, because nothing is going.
      act(() => hook.result.current.cancel());
      await flush();
      expect(results).toEqual(["canceled"]);
    } finally {
      env.restore();
    }
  });

  it("settles the promise with canceled when the component is gone", async () => {
    const env = installAnimate();
    const { hook, element } = setup();
    const results: KeyframesResult[] = [];
    act(() => {
      void hook.result.current.play(SHAKE).then((r) => results.push(r));
    });
    act(() => hook.unmount());
    await flush();
    expect(results).toEqual(["canceled"]);
    expect(env.animations[0]?.cancel).toHaveBeenCalledTimes(1);

    // An end that comes after the component is gone changes nothing.
    await act(async () => {
      env.animations[0]?.finish();
    });
    expect(results).toEqual(["canceled"]);
    expect(element.style.transform).toBe("");
  });

  it("ends the movement when the element is taken out of the page", async () => {
    const env = installAnimate();
    const element = document.createElement("div");
    const ref = { current: element as HTMLDivElement | null };
    // A new option in the middle of a movement changes nothing of the one that is going.
    const hook = renderHook(({ tick }: { tick: number }) => useKeyframes(ref, { duration: tick }), {
      initialProps: { tick: 300 },
    });
    const results: KeyframesResult[] = [];
    act(() => {
      void hook.result.current.play(SHAKE).then((r) => results.push(r));
    });
    // Another element takes the place of the first while the component stays.
    ref.current = document.createElement("section") as unknown as HTMLDivElement;
    act(() => hook.rerender({ tick: 600 }));
    await flush();
    expect(results).toEqual(["canceled"]);
    expect(env.animations[0]?.cancel).toHaveBeenCalledTimes(1);
    expect(hook.result.current.playing).toBe(false);
  });

  it("keeps play and cancel the same function at every render", () => {
    const { hook } = setup();
    const first = hook.result.current;
    hook.rerender();
    const second = hook.result.current;
    expect(second.play).toBe(first.play);
    expect(second.cancel).toBe(first.cancel);
  });

  it("gives false and does nothing on a server", () => {
    const html = renderToString(<Probe options={{ duration: 200 }} />);
    expect(html).toBe("<p>false</p>");
  });
});

function Probe({ options }: { options: Parameters<typeof useKeyframes>[1] }) {
  const ref = useRef<HTMLDivElement>(null);
  const value = useKeyframes(ref, options);
  return <p>{String(value.playing)}</p>;
}
