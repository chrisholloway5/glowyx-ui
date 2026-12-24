import { act, render, screen } from "@testing-library/react";
import { StrictMode, useInsertionEffect, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setAnimations } from "../../test/observers.js";
import { type UseEnterExitOptions, useEnterExit } from "./use-enter-exit.js";

const commits: string[] = [];

function Hint({ open, ...options }: { open: boolean } & UseEnterExitOptions) {
  const ref = useRef<HTMLDivElement>(null);
  const { mounted, motionProps } = useEnterExit(open, ref, options);
  // Only what reaches the page: React may render twice before that.
  useInsertionEffect(() => {
    if (mounted) commits.push(Object.keys(motionProps).join(" "));
  });
  if (!mounted) return null;
  return (
    <div ref={ref} data-testid="hint" {...motionProps}>
      Saved
    </div>
  );
}

const hint = () => screen.queryByTestId("hint");

/** An animation that runs until `end`. */
function animation(endTime = 200) {
  let end = () => {};
  const finished = new Promise<Animation>((resolve) => {
    end = () => resolve({} as Animation);
  });
  const effect = { getComputedTiming: () => ({ endTime }) } as unknown as AnimationEffect;
  return {
    animation: { playState: "running" as const, finished, effect, finish: vi.fn() },
    end: async () => {
      setAnimations([]);
      await act(async () => end());
    },
  };
}

const hideTab = (state: DocumentVisibilityState) => {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
};

afterEach(() => {
  commits.length = 0;
  vi.restoreAllMocks();
});

describe("useEnterExit", () => {
  it("comes in from its starting style", () => {
    const { rerender } = render(<Hint open={false} />);
    expect(hint()).toBeNull();
    rerender(<Hint open />);
    expect(commits.at(0)).toBe("data-open data-starting-style");
    expect(hint()).toHaveAttribute("data-open");
    expect(hint()).not.toHaveAttribute("data-starting-style");
  });

  it("stays until its way out has ended, and is inert meanwhile", async () => {
    const onExited = vi.fn();
    const { rerender } = render(<Hint open onExited={onExited} />);
    const { animation: running, end } = animation();
    setAnimations([running]);
    rerender(<Hint open={false} onExited={onExited} />);
    expect(hint()).toHaveAttribute("data-closed");
    expect(hint()).toHaveAttribute("data-ending-style");
    expect(hint()).toHaveAttribute("inert");
    expect(hint()).not.toHaveAttribute("data-open");
    expect(onExited).not.toHaveBeenCalled();
    await end();
    expect(hint()).toBeNull();
    expect(onExited).toHaveBeenCalledTimes(1);
  });

  it("goes at once when nothing moves, and tells it once in StrictMode", () => {
    const onExited = vi.fn();
    const { rerender } = render(<Hint open onExited={onExited} />, { wrapper: StrictMode });
    rerender(<Hint open={false} onExited={onExited} />);
    expect(hint()).toBeNull();
    expect(onExited).toHaveBeenCalledTimes(1);
  });

  it("keeps the same element when it opens again on its way out", async () => {
    const onExited = vi.fn();
    const { rerender } = render(<Hint open onExited={onExited} />);
    const element = hint();
    const { animation: running, end } = animation();
    setAnimations([running]);
    rerender(<Hint open={false} onExited={onExited} />);
    commits.length = 0;
    rerender(<Hint open onExited={onExited} />);
    expect(commits).not.toContain("data-open data-starting-style");
    await end();
    expect(hint()).toBe(element);
    expect(hint()).not.toHaveAttribute("inert");
    expect(onExited).not.toHaveBeenCalled();
  });

  it("waits for what took the place of a cancelled transition", async () => {
    const { rerender } = render(<Hint open />);
    const second = animation();
    setAnimations([{ ...second.animation, finished: Promise.reject(new Error("cancelled")) }]);
    rerender(<Hint open={false} />);
    setAnimations([second.animation]);
    await act(async () => {});
    expect(hint()).not.toBeNull();
    await second.end();
    expect(hint()).toBeNull();
  });

  it("doesn't wait for an endless animation", () => {
    const { rerender } = render(<Hint open />);
    setAnimations([animation(Number.POSITIVE_INFINITY).animation]);
    rerender(<Hint open={false} />);
    expect(hint()).toBeNull();
  });

  it("doesn't wait in a hidden tab, nor in one that is hidden meanwhile", () => {
    const { rerender } = render(<Hint open />);
    setAnimations([animation().animation]);
    rerender(<Hint open={false} />);
    expect(hint()).not.toBeNull();
    hideTab("hidden");
    expect(hint()).toBeNull();
    rerender(<Hint open />);
    rerender(<Hint open={false} />);
    expect(hint()).toBeNull();
    hideTab("visible");
  });

  it("has no way in at the first render unless that is asked for", () => {
    const { animation: running } = animation();
    setAnimations([running]);
    const { unmount } = render(<Hint open />);
    expect(commits).toEqual(["data-open"]);
    // Keyframes run by themselves, so they are brought to their end.
    expect(running.finish).toHaveBeenCalled();
    unmount();
    commits.length = 0;
    running.finish.mockClear();
    render(<Hint open initial />);
    expect(commits[0]).toBe("data-open data-starting-style");
    expect(running.finish).not.toHaveBeenCalled();
  });

  it("shows on a server what is open, whole", () => {
    const html = renderToString(<Hint open initial />);
    expect(html).toContain("data-open");
    expect(html).not.toContain("starting");
    expect(renderToString(<Hint open={false} />)).toBe("");
  });

  it("doesn't call onExited when the whole component goes", () => {
    const onExited = vi.fn();
    render(<Hint open onExited={onExited} />).unmount();
    expect(onExited).not.toHaveBeenCalled();
  });
});
