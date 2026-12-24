import { act, render, renderHook, screen } from "@testing-library/react";
import { StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useFullscreen } from "./use-fullscreen.js";

let full: Element | null;
const page = document as unknown as Record<string, unknown>;

/** Puts names on the document that jsdom doesn't have. */
function stubPage(values: Record<string, unknown>) {
  for (const [name, value] of Object.entries(values)) {
    Object.defineProperty(document, name, { configurable: true, ...(value as object) });
  }
}

/** As a browser does it: the element changes first, the event follows. */
function setFull(element: Element | null, event = "fullscreenchange") {
  full = element;
  act(() => {
    document.dispatchEvent(new Event(event));
  });
}

const request = vi.fn(function (this: Element) {
  setFull(this);
  return Promise.resolve();
});
const exitPage = vi.fn(() => {
  setFull(null);
  return Promise.resolve();
});

let api: ReturnType<typeof useFullscreen>;

function Player({
  onActiveChange,
  gone = false,
  withVideo = false,
}: {
  onActiveChange?: (active: boolean) => void;
  gone?: boolean;
  withVideo?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const fullscreen = useFullscreen(box, { video: withVideo ? video : undefined, onActiveChange });
  api = fullscreen;
  return (
    <>
      {gone || (
        <div ref={box} data-testid="box">
          <div data-testid="inner" />
          {/* biome-ignore lint/a11y/useMediaCaption: nothing plays here. */}
          {withVideo && <video ref={video} data-testid="video" />}
        </div>
      )}
      <output>{`${fullscreen.supported} ${fullscreen.active}`}</output>
    </>
  );
}

const says = () => screen.getByRole("status").textContent;
const box = () => screen.getByTestId("box");

beforeEach(() => {
  full = null;
  stubPage({
    fullscreenEnabled: { value: true },
    fullscreenElement: { get: () => full },
    exitFullscreen: { value: exitPage },
  });
  Element.prototype.requestFullscreen = request;
});

afterEach(() => {
  vi.clearAllMocks();
  for (const name of [
    "fullscreenEnabled",
    "fullscreenElement",
    "exitFullscreen",
    "webkitFullscreenEnabled",
    "webkitFullscreenElement",
    "webkitExitFullscreen",
  ]) {
    delete page[name];
  }
  for (const name of ["requestFullscreen", "webkitRequestFullscreen"]) {
    Reflect.deleteProperty(Element.prototype, name);
  }
});

describe("useFullscreen", () => {
  it("isn't supported on a server, and is once it runs", () => {
    expect(renderToString(<Player />)).toContain(">false false<");
    render(<Player />, { wrapper: StrictMode });
    expect(says()).toBe("true false");
  });

  it("goes in and out, and says so", () => {
    const onActiveChange = vi.fn();
    render(<Player onActiveChange={onActiveChange} />);
    act(() => api.toggle());
    expect(request.mock.contexts).toEqual([box()]);
    expect(says()).toBe("true true");
    // Already there: no second call.
    act(() => api.enter());
    expect(request).toHaveBeenCalledTimes(1);
    act(() => api.toggle());
    expect(says()).toBe("true false");
    expect(onActiveChange.mock.calls).toEqual([[true], [false]]);
  });

  it("goes by the browser's event and not by the call", () => {
    request.mockImplementationOnce(() => Promise.resolve());
    render(<Player />);
    act(() => api.enter());
    expect(says()).toBe("true false");
    setFull(box());
    expect(says()).toBe("true true");
    // Escape.
    setFull(null);
    expect(says()).toBe("true false");
    expect(exitPage).not.toHaveBeenCalled();
  });

  it.each([
    ["refused", () => Promise.reject(new TypeError("Not from a press"))],
    [
      "thrown out",
      () => {
        throw new TypeError("Not here");
      },
    ],
  ])("raises nothing for a call that is %s", async (_, answer) => {
    request.mockImplementationOnce(answer as never);
    render(<Player />);
    await act(async () => api.enter());
    expect(says()).toBe("true false");
  });

  it("isn't active while an element inside it is, and leaves that alone", () => {
    render(<Player />);
    act(() => api.enter());
    setFull(screen.getByTestId("inner"));
    expect(says()).toBe("true false");
    act(() => api.exit());
    expect(exitPage).not.toHaveBeenCalled();
    setFull(box());
    expect(says()).toBe("true true");
  });

  it("leaves when the component goes and the element stays", () => {
    const outside = { current: document.body };
    const { unmount } = renderHook(() => useFullscreen(outside));
    setFull(document.body);
    unmount();
    expect(exitPage).toHaveBeenCalledTimes(1);
  });

  it("does nothing on unmount when it isn't active", () => {
    const { unmount } = render(<Player />);
    unmount();
    expect(exitPage).not.toHaveBeenCalled();
  });

  it("finds an element that comes later", () => {
    const { rerender } = render(<Player gone />);
    expect(says()).toBe("false false");
    act(() => api.enter());
    rerender(<Player />);
    expect(says()).toBe("true false");
  });

  it("takes Safari's names where there are no others", () => {
    for (const name of ["fullscreenEnabled", "fullscreenElement", "exitFullscreen"]) {
      delete page[name];
    }
    Reflect.deleteProperty(Element.prototype, "requestFullscreen");
    const leave = vi.fn(() => setFull(null, "webkitfullscreenchange"));
    stubPage({
      webkitFullscreenEnabled: { value: true },
      webkitFullscreenElement: { get: () => full },
      webkitExitFullscreen: { value: leave },
    });
    Object.assign(Element.prototype, {
      webkitRequestFullscreen(this: Element) {
        setFull(this, "webkitfullscreenchange");
      },
    });
    render(<Player />);
    act(() => api.enter());
    expect(says()).toBe("true true");
    act(() => api.exit());
    expect(leave).toHaveBeenCalledTimes(1);
    expect(says()).toBe("true false");
  });

  it("enlarges the video itself where nothing else can be", () => {
    delete page.fullscreenEnabled;
    const video = HTMLVideoElement.prototype as unknown as Record<string, unknown>;
    const change = (film: HTMLVideoElement, on: boolean) => {
      Object.assign(film, { webkitDisplayingFullscreen: on });
      act(() => {
        film.dispatchEvent(new Event(on ? "webkitbeginfullscreen" : "webkitendfullscreen"));
      });
    };
    video.webkitEnterFullscreen = function (this: HTMLVideoElement) {
      change(this, true);
    };
    video.webkitExitFullscreen = function (this: HTMLVideoElement) {
      change(this, false);
    };
    render(<Player withVideo />);
    expect(says()).toBe("true false");
    act(() => api.toggle());
    expect(says()).toBe("true true");
    act(() => api.toggle());
    expect(says()).toBe("true false");
    delete video.webkitEnterFullscreen;
    delete video.webkitExitFullscreen;
  });

  it("says no where the page may not, such as in a frame without permission", () => {
    stubPage({ fullscreenEnabled: { value: false } });
    render(<Player />);
    expect(says()).toBe("false false");
    act(() => api.enter());
    expect(request).not.toHaveBeenCalled();
  });
});
