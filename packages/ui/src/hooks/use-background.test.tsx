import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { act, render, screen } from "@testing-library/react";
import { type CSSProperties, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setReducedMotion, triggerIntersection } from "../../test/observers.js";
import { type BackgroundOptions, useBackground } from "./use-background.js";
import { MotionScopeContext } from "./use-motion-scope.js";

type SkyProps = Omit<useRender.ComponentProps<"div">, "ref"> & Omit<BackgroundOptions, "slug">;

let last: ReturnType<typeof useBackground>;

/** A background as a component writes one: what is its own comes after the caller's. */
function Sky({
  count,
  speed,
  paused,
  quiet,
  tone,
  colors,
  className,
  style,
  render: element,
  ...props
}: SkyProps) {
  const sky = useBackground({
    slug: "sky",
    count,
    speed,
    paused,
    quiet,
    tone,
    colors,
    className,
    style,
  });
  last = sky;
  return useRender({
    defaultTagName: "div",
    render: element,
    ref: sky.ref,
    props: mergeProps<"div">(props, sky.root, { children: <i data-sky-cloud="" /> }),
  });
}

const root = () => document.querySelector<HTMLElement>("[data-glowyx-sky]") as HTMLElement;
const see = (inView = true) => act(() => triggerIntersection(root(), inView));

function show(props: SkyProps = {}) {
  const view = render(<Sky {...props} />);
  see();
  return view;
}

function setVisibility(state: DocumentVisibilityState): void {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(document, "visibilityState");
});

describe("useBackground", () => {
  it("says paused on the server and in the first render, so that both agree", async () => {
    const said = vi.spyOn(console, "error");
    const app = (
      <StrictMode>
        <Sky />
      </StrictMode>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(app);
    document.body.append(container);
    expect(last.running).toBe(false);
    expect(root()).toHaveAttribute("data-paused", "");
    const onRecoverableError = vi.fn();
    const page = await act(async () => hydrateRoot(container, app, { onRecoverableError }));
    expect(root()).toHaveAttribute("data-paused", "");
    expect(onRecoverableError).not.toHaveBeenCalled();
    // React 18 says of a server that has a document, as this one, that a layout effect does nothing.
    const calls = said.mock.calls.filter(([text]) => !/useLayoutEffect does nothing/.test(text));
    expect(calls).toEqual([]);
    see();
    expect(root()).not.toHaveAttribute("data-paused");
    expect(last.running).toBe(true);
    await act(async () => page.unmount());
    container.remove();
  });

  it("runs only on screen and in a visible tab", () => {
    show();
    expect(last.running).toBe(true);
    act(() => setVisibility("hidden"));
    expect(last.running).toBe(false);
    expect(root()).toHaveAttribute("data-paused", "");
    act(() => setVisibility("visible"));
    expect(last.running).toBe(true);
    see(false);
    expect(last.running).toBe(false);
    expect(root()).toHaveAttribute("data-paused", "");
  });

  it.each([
    ["paused", { paused: true }],
    ["a speed of 0", { speed: 0 }],
    ["a speed below 0", { speed: -2 }],
  ])("is stopped by %s, on screen too", (_, props) => {
    show(props);
    expect(last).toMatchObject({ running: false, stopped: true });
    expect(root()).toHaveAttribute("data-paused", "asked");
  });

  it("stops with the part of the page around it", () => {
    const page = (paused: boolean) => (
      <MotionScopeContext.Provider value={{ paused, setPaused: () => {} }}>
        <Sky />
      </MotionScopeContext.Provider>
    );
    const { rerender } = render(page(true));
    see();
    expect(last).toMatchObject({ running: false, stopped: true });
    expect(root()).toHaveAttribute("data-paused", "asked");
    rerender(page(false));
    expect(last).toMatchObject({ running: true, stopped: false });
    expect(root()).not.toHaveAttribute("data-paused");
  });

  it("does not run with reduced motion, and nobody asked it to stop", () => {
    setReducedMotion(true);
    show();
    expect(last).toMatchObject({ running: false, reduced: true, stopped: false });
    act(() => setReducedMotion(false));
    expect(last).toMatchObject({ running: true, reduced: false });
  });

  it.each([
    [undefined, 1],
    [2, 2],
    [0.25, 0.25],
    [0, 1],
    [-3, 1],
    [Number.NaN, 1],
    [Number.POSITIVE_INFINITY, 1],
    [Number.NEGATIVE_INFINITY, 1],
  ])("makes of speed %s a rate that is safe to divide by", (speed, rate) => {
    render(<Sky speed={speed} />);
    expect(last.rate).toBe(rate);
  });

  // With another duration an animation would jump to another place as it stops.
  it("keeps its rate while it is stopped", () => {
    const { rerender } = render(<Sky speed={2} />);
    rerender(<Sky speed={0} />);
    expect(last).toMatchObject({ rate: 2, stopped: true });
    rerender(<Sky speed={2} paused />);
    expect(last).toMatchObject({ rate: 2, stopped: true });
  });

  it("stays decoration, whatever the caller passes", () => {
    render(
      <Sky aria-hidden={false} data-paused="mine" data-glowyx-sky="mine">
        <b>Stray</b>
      </Sky>,
    );
    expect(root()).toHaveAttribute("aria-hidden", "true");
    expect(root()).toHaveAttribute("data-glowyx-sky", "");
    expect(root()).toHaveAttribute("data-paused", "");
    expect(screen.queryByText("Stray")).toBeNull();
    expect(root().querySelector("[data-sky-cloud]")).not.toBeNull();
  });

  it("fills its parent from behind, and stays out of forced colours and print", () => {
    render(<Sky />);
    expect(root().classList[0]).toBe("glowyx");
    expect(root()).toHaveClass(
      "pointer-events-none",
      "absolute",
      "inset-0",
      "-z-10",
      "forced-colors:hidden",
      "print:hidden",
    );
  });

  it("puts the caller's class last and the caller's style over its own", () => {
    const style = { "--glowyx-sky-2": "teal", opacity: 0.5 } as CSSProperties;
    render(<Sky className="mine absolute -z-20" style={style} />);
    expect([...root().classList].at(-1)).toBe("-z-20");
    expect(root()).not.toHaveClass("-z-10");
    expect(root().style.getPropertyValue("--glowyx-sky-2")).toBe("teal");
    expect(root().style.getPropertyValue("--glowyx-sky-1")).toMatch(/^var\(--glow-1,/);
    expect(root().style.opacity).toBe("0.5");
  });

  it.each([
    [undefined, null],
    [false, null],
    [true, "center"],
    ["start" as const, "start"],
  ])("with quiet %s says %s", (quiet, expected) => {
    render(<Sky quiet={quiet} />);
    expect(root().getAttribute("data-quiet")).toBe(expected);
  });

  it("gives as many colours as it was asked for, on the root and to scripts", () => {
    const written = () =>
      [...root().style]
        .filter((name) => name.startsWith("--glowyx-sky-"))
        .map((name) => root().style.getPropertyValue(name));
    const { rerender } = render(<Sky colors={["red", "blue"]} />);
    expect(last.colors).toEqual(["red", "blue", "blue"]);
    expect(written()).toEqual(last.colors);
    rerender(<Sky colors={["red", "blue"]} count={1} />);
    expect(last.colors).toEqual(["red"]);
    expect(written()).toEqual(["red"]);
    // For a background without colours of its own.
    rerender(<Sky count={0} />);
    expect(last.colors).toEqual([]);
    expect(written()).toEqual([]);
    rerender(<Sky count={4} />);
    expect(last.colors.map((color) => /--[\w-]+/.exec(color)?.[0])).toEqual([
      "--glow-1",
      "--glow-2",
      "--glow-3",
      "--glow-1",
    ]);
    rerender(<Sky tone="primary" count={2} />);
    expect(written().every((color) => color.startsWith("var(--primary,"))).toBe(true);
  });

  it("watches the element that is there, also after another took its place", () => {
    const { rerender } = show();
    const first = root();
    rerender(<Sky render={<section />} />);
    expect(root().tagName).toBe("SECTION");
    act(() => triggerIntersection(first, false));
    see();
    expect(last.running).toBe(true);
    see(false);
    expect(last.running).toBe(false);
  });
});
