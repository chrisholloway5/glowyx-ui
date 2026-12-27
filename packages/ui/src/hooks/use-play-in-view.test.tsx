import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setReducedMotion, triggerIntersection } from "../../test/observers.js";
import { MotionScopeContext } from "./use-motion-scope.js";
import { type UsePlayInViewOptions, usePlayInView } from "./use-play-in-view.js";

interface MediaState {
  paused: boolean;
  ended: boolean;
  currentTime: number;
}

const states = new WeakMap<HTMLMediaElement, MediaState>();

/** Set by a test to make the next `play()` refuse, as a browser does with sound or a battery saver. */
let refusal: Error | null = null;

function held(el: HTMLMediaElement): MediaState {
  let state = states.get(el);
  if (!state) {
    state = { paused: true, ended: false, currentTime: 0 };
    states.set(el, state);
  }
  return state;
}

/** jsdom has no media: stand-ins that fire the events a browser would, a moment later. */
function installMedia(): void {
  const proto = HTMLMediaElement.prototype;
  Object.defineProperty(proto, "paused", {
    configurable: true,
    get(this: HTMLMediaElement) {
      return held(this).paused;
    },
  });
  Object.defineProperty(proto, "ended", {
    configurable: true,
    get(this: HTMLMediaElement) {
      return held(this).ended;
    },
  });
  Object.defineProperty(proto, "currentTime", {
    configurable: true,
    get(this: HTMLMediaElement) {
      return held(this).currentTime;
    },
    set(this: HTMLMediaElement, value: number) {
      held(this).currentTime = value;
    },
  });
  proto.play = function (this: HTMLMediaElement) {
    if (refusal) return Promise.reject(refusal);
    const state = held(this);
    state.paused = false;
    state.ended = false;
    setTimeout(() => {
      this.dispatchEvent(new Event("play"));
      this.dispatchEvent(new Event("playing"));
    }, 0);
    return Promise.resolve();
  };
  proto.pause = function (this: HTMLMediaElement) {
    held(this).paused = true;
    setTimeout(() => this.dispatchEvent(new Event("pause")), 0);
  };
}

/** What the browser's own controls do: the element stops, and says so. */
function personPause(el: HTMLMediaElement): void {
  held(el).paused = true;
  act(() => el.dispatchEvent(new Event("pause")));
}

function personPlay(el: HTMLMediaElement): void {
  held(el).paused = false;
  act(() => {
    el.dispatchEvent(new Event("play"));
    el.dispatchEvent(new Event("playing"));
  });
}

/** At the end of a film the browser fires "pause" before "ended", with ended true. */
function endOfFilm(el: HTMLMediaElement): void {
  const state = held(el);
  state.paused = true;
  state.ended = true;
  act(() => {
    el.dispatchEvent(new Event("pause"));
    el.dispatchEvent(new Event("ended"));
  });
}

function hidePage(): void {
  Object.defineProperty(document, "visibilityState", {
    value: "hidden",
    configurable: true,
  });
  act(() => document.dispatchEvent(new Event("visibilitychange")));
}

function showPage(): void {
  Object.defineProperty(document, "visibilityState", {
    value: "visible",
    configurable: true,
  });
  act(() => document.dispatchEvent(new Event("visibilitychange")));
}

function saveData(on: boolean): void {
  Object.defineProperty(navigator, "connection", {
    value: on ? { saveData: true } : undefined,
    configurable: true,
  });
}

const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));

const status = () => screen.getByRole("status").textContent;

const film = () => screen.getByTestId<HTMLVideoElement>("film");

interface ProbeProps {
  options?: UsePlayInViewOptions;
  which?: "a" | "b";
  autoPlay?: boolean;
}

function Probe({ options, which = "a", autoPlay = false }: ProbeProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const state = usePlayInView(ref, options);
  return (
    <>
      <video key={which} ref={ref} data-testid="film" muted autoPlay={autoPlay} />
      <output>{`${state.playing}|${state.resting ?? "none"}`}</output>
      <button type="button" onClick={state.play}>
        Play
      </button>
      <button type="button" onClick={state.pause}>
        Pause
      </button>
    </>
  );
}

const seen: unknown[] = [];

function Watch() {
  const ref = useRef<HTMLVideoElement>(null);
  const state = usePlayInView(ref);
  seen.push(state.play, state.pause);
  return <video ref={ref} data-testid="film" muted />;
}

function Paused({ children }: { children: ReactNode }) {
  return (
    <MotionScopeContext.Provider value={{ paused: true, setPaused: () => {} }}>
      {children}
    </MotionScopeContext.Provider>
  );
}

beforeEach(() => {
  refusal = null;
  installMedia();
});

afterEach(() => {
  setReducedMotion(false);
  saveData(false);
  showPage();
});

describe("usePlayInView", () => {
  it("plays in view and rests out of it", async () => {
    render(<Probe />);
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    expect(status()).toBe("true|none");
    expect(el.paused).toBe(false);
    act(() => triggerIntersection(el, false));
    await settle();
    expect(status()).toBe("false|none");
    expect(el.paused).toBe(true);
  });

  it("rests while the page is hidden, and goes on when it comes back", async () => {
    render(<Probe />);
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    expect(status()).toBe("true|none");
    hidePage();
    await settle();
    expect(status()).toBe("false|none");
    expect(el.paused).toBe(true);
    showPage();
    await settle();
    expect(status()).toBe("true|none");
  });

  it("keeps a person's pause when it comes back into view, until they play again", async () => {
    render(<Probe />);
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    personPause(el);
    expect(status()).toBe("false|person");
    act(() => triggerIntersection(el, false));
    await settle();
    act(() => triggerIntersection(el, true));
    await settle();
    expect(status()).toBe("false|person");
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    await settle();
    expect(status()).toBe("true|none");
  });

  it("doesn't take its own pause for a person's", async () => {
    render(<Probe />);
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    act(() => triggerIntersection(el, false));
    await settle();
    expect(status()).toBe("false|none");
    act(() => triggerIntersection(el, true));
    await settle();
    expect(status()).toBe("true|none");
  });

  it("takes a person's play from the browser's own controls as their word", async () => {
    render(<Probe />);
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    personPause(el);
    expect(status()).toBe("false|person");
    personPlay(el);
    await settle();
    expect(status()).toBe("true|none");
  });

  it("stays still with reduced motion, and a person's play works all the same", async () => {
    setReducedMotion(true);
    render(<Probe />);
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    expect(status()).toBe("false|motion");
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    await settle();
    expect(status()).toBe("true|none");
    act(() => triggerIntersection(el, false));
    await settle();
    expect(status()).toBe("false|none");
    act(() => triggerIntersection(el, true));
    await settle();
    expect(status()).toBe("true|none");
  });

  it("stops when motion is switched off while it plays, also what a person started", async () => {
    render(<Probe />);
    const el = film();
    act(() => triggerIntersection(el, true));
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    await settle();
    expect(status()).toBe("true|none");
    act(() => setReducedMotion(true));
    await settle();
    expect(el.paused).toBe(true);
    expect(status()).toBe("false|motion");
    act(() => setReducedMotion(false));
    await settle();
    expect(status()).toBe("true|none");
  });

  it("goes on when it is paused and played again before the browser has said a word", async () => {
    render(<Probe />);
    const el = film();
    act(() => triggerIntersection(el, true));
    act(() => triggerIntersection(el, false));
    act(() => triggerIntersection(el, true));
    await settle();
    expect(status()).toBe("true|none");
  });

  it("takes a person's word after a refusal too", async () => {
    refusal = new DOMException("Not allowed to play", "NotAllowedError");
    render(<Probe />);
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    refusal = null;
    personPlay(el);
    expect(status()).toBe("true|none");
    personPause(el);
    expect(status()).toBe("false|person");
  });

  it("plays another film in the same element", async () => {
    render(<Probe />);
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    personPause(el);
    act(() => el.dispatchEvent(new Event("emptied")));
    await settle();
    expect(status()).toBe("true|none");
  });

  it("goes on in a window of its own when it leaves the view", async () => {
    render(<Probe />);
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    Object.defineProperty(document, "pictureInPictureElement", { value: el, configurable: true });
    act(() => triggerIntersection(el, false));
    await settle();
    expect(status()).toBe("true|none");
    Reflect.deleteProperty(document, "pictureInPictureElement");
    act(() => el.dispatchEvent(new Event("leavepictureinpicture")));
    await settle();
    expect(status()).toBe("false|none");
  });

  it("stays still inside a paused scope", async () => {
    render(<Probe />, { wrapper: Paused });
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    expect(status()).toBe("false|motion");
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    await settle();
    expect(status()).toBe("true|none");
  });

  it("stays still when the browser is saving data", async () => {
    saveData(true);
    render(<Probe />);
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    expect(status()).toBe("false|data");
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    await settle();
    expect(status()).toBe("true|none");
  });

  it("takes a refusal of the browser for a block, and not for an error", async () => {
    refusal = new DOMException("Not allowed to play", "NotAllowedError");
    render(<Probe />);
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    expect(status()).toBe("false|blocked");
    refusal = null;
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    await settle();
    expect(status()).toBe("true|none");
  });

  it("says that the browser refused, also after somebody's press", async () => {
    setReducedMotion(true);
    refusal = new DOMException("The film can't be found", "NotSupportedError");
    render(<Probe />);
    act(() => triggerIntersection(film(), true));
    await settle();
    expect(status()).toBe("false|motion");
    setReducedMotion(false);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    await settle();
    expect(status()).toBe("false|blocked");
  });

  it("doesn't take the start of autoplay for a person's", async () => {
    setReducedMotion(true);
    render(<Probe autoPlay />);
    const el = film();
    act(() => triggerIntersection(el, true));
    // The browser asks the element once enough of the film is there.
    if (el.autoplay) personPlay(el);
    await settle();
    expect(status()).toBe("false|motion");
  });

  it("goes on in the full screen of an iPhone, whatever turns below it", async () => {
    render(<Probe />);
    const el = film() as HTMLVideoElement & { webkitDisplayingFullscreen?: boolean };
    act(() => triggerIntersection(el, true));
    await settle();
    el.webkitDisplayingFullscreen = true;
    act(() => triggerIntersection(el, false));
    await settle();
    expect(status()).toBe("true|none");
    el.webkitDisplayingFullscreen = false;
    act(() => el.dispatchEvent(new Event("webkitendfullscreen")));
    await settle();
    expect(status()).toBe("false|none");
  });

  it("takes an AbortError for nothing at all", async () => {
    refusal = new DOMException("Stopped before it began", "AbortError");
    render(<Probe />);
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    expect(status()).toBe("false|none");
  });

  it("takes the end of a film for no person's pause", async () => {
    render(<Probe />);
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    endOfFilm(el);
    expect(status()).toBe("false|none");
  });

  it("sends the element back to its start when it rests, with rewind", async () => {
    render(<Probe options={{ rewind: true }} />);
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    act(() => {
      held(el).currentTime = 12;
    });
    act(() => triggerIntersection(el, false));
    await settle();
    expect(el.currentTime).toBe(0);
  });

  it("doesn't rewind for a page that is hidden, nor what stands at its start", async () => {
    render(<Probe options={{ rewind: true }} />);
    const el = film();
    const set = vi.spyOn(el, "currentTime", "set");
    act(() => triggerIntersection(el, false));
    await settle();
    expect(set).not.toHaveBeenCalled();
    act(() => triggerIntersection(el, true));
    await settle();
    held(el).currentTime = 12;
    hidePage();
    await settle();
    expect(el.paused).toBe(true);
    expect(el.currentTime).toBe(12);
    showPage();
    await settle();
    expect(status()).toBe("true|none");
    expect(el.currentTime).toBe(12);
  });

  it("leaves the element alone when it is not enabled", async () => {
    render(<Probe options={{ enabled: false }} />);
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    expect(status()).toBe("false|none");
    expect(el.paused).toBe(true);
  });

  it("follows the ref to another element, and hears nothing of the old one", async () => {
    const { rerender } = render(<Probe which="a" />);
    const first = film();
    act(() => triggerIntersection(first, true));
    await settle();
    expect(status()).toBe("true|none");
    rerender(<Probe which="b" />);
    const second = film();
    expect(second).not.toBe(first);
    await settle();
    // The new one hasn't been looked at yet, and the old one is out of the page.
    act(() => triggerIntersection(second, true));
    await settle();
    expect(status()).toBe("true|none");
    act(() => first.dispatchEvent(new Event("pause")));
    expect(status()).toBe("true|none");
    personPause(second);
    expect(status()).toBe("false|person");
  });

  it("pauses an element that stays in the page when it goes", async () => {
    const { unmount } = render(<Probe />);
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    expect(el.paused).toBe(false);
    unmount();
    expect(el.paused).toBe(true);
  });

  it("takes its listeners off the element when it goes", async () => {
    const remove = vi.spyOn(HTMLMediaElement.prototype, "removeEventListener");
    const { unmount } = render(<Probe />);
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    unmount();
    const taken = remove.mock.calls.map((call) => String(call[0]));
    for (const name of ["play", "pause", "ended", "emptied"]) {
      expect(taken).toContain(name);
    }
    remove.mockRestore();
  });

  it("watches once, and plays once, under StrictMode", async () => {
    render(<Probe />, { wrapper: StrictMode });
    const el = film();
    act(() => triggerIntersection(el, true));
    await settle();
    expect(status()).toBe("true|none");
    expect(el.paused).toBe(false);
  });

  it("gives its first value on a server and doesn't throw", () => {
    expect(renderToString(<Probe />)).toContain("false|none");
  });

  it("keeps the same play and pause in every render", () => {
    seen.length = 0;
    const { rerender } = render(<Watch />);
    rerender(<Watch />);
    expect(new Set(seen).size).toBe(2);
  });
});
