import { act, render, renderHook, screen } from "@testing-library/react";
import { StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePictureInPicture } from "./use-picture-in-picture.js";

let pip: Element | null;
const page = document as unknown as Record<string, unknown>;

/** Puts names on the document that jsdom doesn't have. */
function stubPage(values: Record<string, unknown>) {
  for (const [name, value] of Object.entries(values)) {
    Object.defineProperty(document, name, { configurable: true, ...(value as object) });
  }
}

const video = () => screen.getByTestId<HTMLVideoElement>("video");

/** The video that is in the small window, so that its events can be sent after it is gone. */
let shown: HTMLVideoElement | null = null;

/** As a browser does it: the element changes first, the event of the video follows. */
function change(element: Element | null, film: HTMLVideoElement | null = shown) {
  pip = element;
  film?.dispatchEvent(new Event(element ? "enterpictureinpicture" : "leavepictureinpicture"));
}
/** The same, by somebody who isn't the page. */
const setPip = (element: Element | null, film: HTMLVideoElement) =>
  act(() => change(element, film));

const request = vi.fn(function (this: HTMLVideoElement) {
  shown = this;
  change(this);
  return Promise.resolve(this);
});
const exit = vi.fn(() => {
  change(null);
  return Promise.resolve();
});

let api: ReturnType<typeof usePictureInPicture>;

function Player() {
  const film = useRef<HTMLVideoElement>(null);
  const picture = usePictureInPicture(film);
  api = picture;
  return (
    <>
      <video ref={film} data-testid="video">
        <track kind="captions" srcLang="en" label="English" />
      </video>
      <output>{`${picture.supported} ${picture.active}`}</output>
    </>
  );
}

/** One component whose video is replaced by another, or by none. */
function Changing({ show }: { show: string | null }) {
  const film = useRef<HTMLVideoElement>(null);
  const picture = usePictureInPicture(film);
  api = picture;
  return (
    <>
      {show && (
        <video key={show} ref={film} data-testid="video">
          <track kind="captions" srcLang="en" label="English" />
        </video>
      )}
      <output>{`${picture.supported} ${picture.active}`}</output>
    </>
  );
}

function Silent() {
  const film = useRef<HTMLVideoElement>(null);
  const picture = usePictureInPicture(film);
  api = picture;
  return (
    <>
      <video
        ref={(node) => {
          film.current = node;
          // jsdom has no such property, and React's attribute reaches none.
          if (node) node.disablePictureInPicture = true;
        }}
        data-testid="video"
      >
        <track kind="captions" srcLang="en" label="English" />
      </video>
      <output>{`${picture.supported} ${picture.active}`}</output>
    </>
  );
}

const says = () => screen.getByRole("status").textContent;

beforeEach(() => {
  pip = null;
  shown = null;
  stubPage({
    pictureInPictureEnabled: { value: true },
    pictureInPictureElement: { get: () => pip },
    exitPictureInPicture: { value: exit },
  });
  Object.defineProperty(HTMLVideoElement.prototype, "requestPictureInPicture", {
    configurable: true,
    value: request,
  });
});

afterEach(() => {
  vi.clearAllMocks();
  for (const name of [
    "pictureInPictureEnabled",
    "pictureInPictureElement",
    "exitPictureInPicture",
  ]) {
    delete page[name];
  }
});

describe("usePictureInPicture", () => {
  it("isn't supported on a server, and is once it runs", () => {
    expect(renderToString(<Player />)).toContain(">false false<");
    render(<Player />, { wrapper: StrictMode });
    expect(says()).toBe("true false");
  });

  it("isn't supported while the video says disablePictureInPicture", async () => {
    render(<Silent />);
    expect(says()).toBe("false false");
    await act(async () => {
      expect(await api.enter()).toBe(false);
    });
    expect(request).not.toHaveBeenCalled();
  });

  it("isn't supported where the page has no pictureInPictureEnabled", () => {
    stubPage({ pictureInPictureEnabled: { value: undefined } });
    render(<Player />);
    expect(says()).toBe("false false");
  });

  it("asks the browser and says so when the video comes back", async () => {
    render(<Player />);
    await act(async () => {
      expect(await api.enter()).toBe(true);
    });
    expect(request.mock.contexts).toEqual([video()]);
    expect(says()).toBe("true true");
    // Already there: no second call.
    await act(async () => {
      expect(await api.enter()).toBe(true);
    });
    expect(request).toHaveBeenCalledTimes(1);
    await act(async () => {
      await api.leave();
    });
    expect(exit).toHaveBeenCalledTimes(1);
    expect(says()).toBe("true false");
  });

  it("goes by the events of the video and not by the calls", async () => {
    request.mockImplementationOnce(() => Promise.resolve(video()));
    render(<Player />);
    await act(async () => {
      expect(await api.enter()).toBe(false);
    });
    expect(says()).toBe("true false");
    setPip(video(), video());
    expect(says()).toBe("true true");
    // The close button of the small window.
    setPip(null, video());
    expect(says()).toBe("true false");
    expect(exit).not.toHaveBeenCalled();
  });

  it("toggles by what the browser shows", async () => {
    render(<Player />);
    await act(async () => {
      await api.toggle();
    });
    expect(says()).toBe("true true");
    await act(async () => {
      await api.toggle();
    });
    expect(exit).toHaveBeenCalledTimes(1);
    expect(says()).toBe("true false");
  });

  it("isn't active while another video is, and leaves that one alone", async () => {
    const other = document.createElement("video");
    document.body.append(other);
    render(<Player />);
    setPip(other, video());
    expect(says()).toBe("true false");
    await act(async () => {
      await api.leave();
    });
    expect(exit).not.toHaveBeenCalled();
    expect(pip).toBe(other);
    other.remove();
  });

  it.each([
    ["refused", () => Promise.reject(new Error("Not from a press"))],
    [
      "thrown out",
      () => {
        throw new Error("No data yet");
      },
    ],
  ])("gives false for a call that is %s", async (_, answer) => {
    request.mockImplementationOnce(answer as never);
    render(<Player />);
    await act(async () => {
      expect(await api.enter()).toBe(false);
    });
    expect(says()).toBe("true false");
  });

  it("takes the video out when the component goes", async () => {
    const { unmount } = render(<Player />);
    await act(async () => {
      await api.enter();
    });
    unmount();
    expect(exit).toHaveBeenCalledTimes(1);
  });

  it("does nothing on unmount when it isn't in the small window", () => {
    const { unmount } = render(<Player />);
    unmount();
    expect(exit).not.toHaveBeenCalled();
  });

  it("takes the video out again when the browser answers after the component went", async () => {
    let answer: ((video: HTMLVideoElement) => void) | undefined;
    request.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );
    const { unmount } = render(<Player />);
    const film = video();
    const asked = api.enter();
    unmount();
    expect(exit).not.toHaveBeenCalled();
    pip = film;
    answer?.(film);
    await expect(asked).resolves.toBe(false);
    expect(exit).toHaveBeenCalledTimes(1);
  });

  it("says nothing of a small window that somebody has closed in the same moment", async () => {
    render(<Player />);
    await act(async () => {
      await api.enter();
    });
    exit.mockImplementationOnce(() =>
      Promise.reject(new DOMException("None", "InvalidStateError")),
    );
    await act(async () => {
      await expect(api.leave()).resolves.toBeUndefined();
    });
  });

  it("hears of a video that comes later, and of one that goes", async () => {
    const { rerender } = render(<Changing show={null} />);
    expect(says()).toBe("false false");
    rerender(<Changing show="first" />);
    expect(says()).toBe("true false");
    await act(async () => {
      await api.enter();
    });
    expect(says()).toBe("true true");
    rerender(<Changing show={null} />);
    expect(exit).toHaveBeenCalledTimes(1);
    expect(says()).toBe("false false");
  });

  it("goes over to a video that takes the place of the first", async () => {
    const { rerender } = render(<Changing show="first" />);
    const first = video();
    await act(async () => {
      await api.enter();
    });
    rerender(<Changing show="second" />);
    expect(video()).not.toBe(first);
    expect(says()).toBe("true false");
    await act(async () => {
      await api.enter();
    });
    expect(request.mock.contexts).toEqual([first, video()]);
    expect(says()).toBe("true true");
  });

  it("keeps the same functions on every render", () => {
    const { rerender } = render(<Player />);
    const before = { enter: api.enter, leave: api.leave, toggle: api.toggle };
    rerender(<Player />);
    expect(api.enter).toBe(before.enter);
    expect(api.leave).toBe(before.leave);
    expect(api.toggle).toBe(before.toggle);
  });

  it("does nothing while there is no video", async () => {
    const outside = { current: null };
    const { result, unmount } = renderHook(() => usePictureInPicture(outside));
    expect(result.current.supported).toBe(false);
    await act(async () => {
      expect(await result.current.enter()).toBe(false);
      await result.current.leave();
      await result.current.toggle();
    });
    expect(request).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();
    unmount();
  });
});
