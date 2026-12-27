import { act, render, screen } from "@testing-library/react";
import { type RefObject, StrictMode, useRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { useEventListener } from "./use-event-listener.js";

const say = (target: EventTarget, type: string, init?: EventInit) => {
  const event = new Event(type, { bubbles: true, cancelable: true, ...init });
  act(() => void target.dispatchEvent(event));
  return event;
};

function Listener({
  onPing,
  ...options
}: { onPing: (event: Event) => void } & Parameters<typeof useEventListener>[2]) {
  useEventListener("ping", onPing, options);
  return null;
}

function Box({ as: As, heard }: { as: "p" | "h2"; heard: () => void }) {
  const ref = useRef<HTMLElement>(null);
  useEventListener("ping", heard, { target: ref });
  return <As ref={ref as never}>Text</As>;
}

/** A web component with something of its own inside the shadow root. */
class Panel extends HTMLElement {
  constructor() {
    super();
    const inside = this.attachShadow({ mode: "open" });
    inside.innerHTML = "<button>Press</button>";
  }
}
customElements.define("glow-panel", Panel);

/** Listens where the event starts, so that the order of the two can be read. */
function Inside({ heard }: { heard: () => void }) {
  const ref = useRef<HTMLElement>(null);
  useEventListener("ping", heard, { target: ref });
  return <p ref={ref as never}>Text</p>;
}

/** Read by the type check, never drawn. */
function Typed({ socket, video }: { socket: WebSocket | null; video: HTMLVideoElement }) {
  const [query] = useState<MediaQueryList | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const icon: RefObject<SVGSVGElement | null> = useRef<SVGSVGElement>(null);
  const off = { enabled: false };
  useEventListener("keydown", (e) => expectTypeOf(e).toEqualTypeOf<KeyboardEvent>(), off);
  useEventListener("message", (e) => expectTypeOf(e).toEqualTypeOf<MessageEvent>(), {
    ...off,
    target: "window",
  });
  useEventListener("visibilitychange", (e) => expectTypeOf(e).toEqualTypeOf<Event>(), {
    ...off,
    target: "document",
  });
  useEventListener("wheel", (e) => expectTypeOf(e).toEqualTypeOf<WheelEvent>(), {
    target: box,
    passive: false,
  });
  useEventListener("pointerdown", (e) => expectTypeOf(e).toEqualTypeOf<PointerEvent>(), {
    target: icon,
  });
  useEventListener("close", (e) => expectTypeOf(e).toEqualTypeOf<CloseEvent>(), {
    target: socket,
  });
  useEventListener("change", (e) => expectTypeOf(e).toEqualTypeOf<MediaQueryListEvent>(), {
    target: query,
  });
  useEventListener("timeupdate", (e) => expectTypeOf(e).toEqualTypeOf<Event>(), {
    target: video,
  });
  useEventListener<CustomEvent<number>>(
    "item-added",
    (e) => expectTypeOf(e.detail).toEqualTypeOf<number>(),
    { target: "document" },
  );
  useEventListener("item-added", (e) => expectTypeOf(e).toEqualTypeOf<Event>());
  return null;
}

afterEach(() => vi.restoreAllMocks());

describe("useEventListener", () => {
  it("runs the newest function without adding it again", () => {
    const add = vi.spyOn(window, "addEventListener");
    const heard: string[] = [];
    const { rerender } = render(<Listener onPing={() => heard.push("first")} />);
    rerender(<Listener onPing={() => heard.push("second")} />);
    say(window, "ping");
    expect(heard).toEqual(["second"]);
    expect(add.mock.calls.filter(([type]) => type === "ping")).toHaveLength(1);
  });

  it("listens to the document, to any object with events, and to nothing for null", () => {
    const socket = new EventTarget();
    const heard = vi.fn();
    const { rerender } = render(<Listener onPing={heard} target="document" />);
    say(window, "ping");
    expect(heard).not.toHaveBeenCalled();
    say(document, "ping");
    expect(heard).toHaveBeenCalledTimes(1);
    rerender(<Listener onPing={heard} target={null} />);
    say(document, "ping");
    say(window, "ping");
    expect(heard).toHaveBeenCalledTimes(1);
    rerender(<Listener onPing={heard} target={socket} />);
    say(socket, "ping");
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it("goes with a ref to the element that takes another's place", () => {
    const heard = vi.fn();
    const { rerender } = render(<Box as="p" heard={heard} />);
    const old = screen.getByText("Text");
    say(old, "ping");
    expect(heard).toHaveBeenCalledTimes(1);
    rerender(<Box as="h2" heard={heard} />);
    say(old, "ping");
    expect(heard).toHaveBeenCalledTimes(1);
    say(screen.getByRole("heading"), "ping");
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it("is taken away by enabled, and comes back", () => {
    const heard = vi.fn();
    const { rerender } = render(<Listener onPing={heard} enabled={false} />);
    say(window, "ping");
    expect(heard).not.toHaveBeenCalled();
    rerender(<Listener onPing={heard} />);
    say(window, "ping");
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("listens once in StrictMode, and leaves nothing", () => {
    const heard = vi.fn();
    const { unmount } = render(<Listener onPing={heard} capture />, { wrapper: StrictMode });
    say(window, "ping");
    expect(heard).toHaveBeenCalledTimes(1);
    unmount();
    say(window, "ping");
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("hands on capture and passive, and leaves passive to the browser otherwise", () => {
    const add = vi.spyOn(window, "addEventListener");
    const { rerender } = render(<Listener onPing={() => {}} />);
    rerender(<Listener onPing={() => {}} capture passive={false} />);
    expect(add.mock.calls.filter(([type]) => type === "ping").map((call) => call[2])).toEqual([
      { capture: false },
      { capture: true, passive: false },
    ]);
  });

  it("doesn't hear the event during which it was added", () => {
    const heard = vi.fn();
    const { rerender } = render(<Listener onPing={heard} enabled={false} />);
    const start = () => rerender(<Listener onPing={heard} />);
    document.body.addEventListener("ping", start, { once: true });
    say(document.body, "ping");
    expect(heard).not.toHaveBeenCalled();
    say(document.body, "ping");
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("renders on a server", () => {
    expect(renderToString(<Listener onPing={() => {}} />)).toBe("");
  });

  it("types the event by target and name", () => {
    expect(Typed).toBeInstanceOf(Function);
  });

  it("takes the component as the target, and the element inside as the first of the path", () => {
    const host = document.createElement("glow-panel");
    document.body.append(host);
    const inner = host.shadowRoot?.querySelector("button");
    if (!inner) throw new Error("The panel keeps no button inside.");
    // The path is only there while the event is on its way, so it is read inside the listener.
    const seen: { target: EventTarget | null; first: EventTarget | undefined }[] = [];
    render(
      <Listener
        onPing={(event) => seen.push({ target: event.target, first: event.composedPath()[0] })}
        target={host}
      />,
    );
    say(inner, "ping", { composed: true });
    expect(seen).toHaveLength(1);
    expect(seen[0]?.target).toBe(host);
    expect(seen[0]?.first).toBe(inner);
    host.remove();
  });

  it("hears the event on its way down, before what lies inside the target", () => {
    const order: string[] = [];
    render(
      <>
        <Listener onPing={() => order.push("outside")} capture target="document" />
        <Inside heard={() => order.push("inside")} />
      </>,
    );
    say(screen.getByText("Text"), "ping");
    expect(order).toEqual(["outside", "inside"]);
  });

  it("lets preventDefault take hold only when passive is not true", () => {
    const stop = (event: Event) => event.preventDefault();
    const { rerender } = render(<Listener onPing={stop} passive />);
    expect(say(window, "ping").defaultPrevented).toBe(false);
    rerender(<Listener onPing={stop} passive={false} />);
    expect(say(window, "ping").defaultPrevented).toBe(true);
  });
});
