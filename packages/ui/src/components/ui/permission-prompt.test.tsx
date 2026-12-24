import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { PermissionPrompt, usePermission } from "./permission-prompt.js";

type Word = "prompt" | "granted" | "denied";

/** A browser's list of permissions, with an entry that can change. */
class Entry extends EventTarget {
  state: Word;
  constructor(state: Word) {
    super();
    this.state = state;
  }
  become(state: Word) {
    this.state = state;
    this.dispatchEvent(new Event("change"));
  }
}

let entries: Record<string, Entry> = {};
const getUserMedia = vi.fn();
const stopTrack = vi.fn();

class Stream {
  getTracks() {
    return [{ stop: stopTrack }];
  }
}
const refusal = (message = "Permission denied") => new DOMException(message, "NotAllowedError");

function install(name: string, value: unknown, on: object = navigator) {
  Object.defineProperty(on, name, { configurable: true, value });
}

beforeEach(() => {
  entries = { camera: new Entry("prompt"), microphone: new Entry("prompt") };
  install("permissions", {
    query: async ({ name }: { name: string }) => {
      if (!entries[name]) throw new TypeError(`${name} isn't known`);
      return entries[name];
    },
  });
  install("mediaDevices", { getUserMedia });
  vi.stubGlobal("MediaStream", Stream);
});
afterEach(() => {
  for (const name of ["permissions", "mediaDevices"]) Reflect.deleteProperty(navigator, name);
  for (const name of ["isSecureContext", "Notification"]) Reflect.deleteProperty(window, name);
  Reflect.deleteProperty(document, "featurePolicy");
  vi.unstubAllGlobals();
  vi.resetAllMocks();
  localStorage.clear();
});

const camera = {
  permission: "camera",
  title: "Let others see you",
  description: "Nothing is recorded.",
} as const;
const region = () => screen.findByRole("region", { name: "Let others see you" });
const allow = () => screen.getByRole("button", { name: "Allow" });

describe("PermissionPrompt", () => {
  it("says why, and asks the browser only after a press", async () => {
    const stream = new Stream();
    getUserMedia.mockResolvedValue(stream);
    const onGranted = vi.fn();
    render(
      <PermissionPrompt {...camera} onGranted={onGranted}>
        <p>You are on camera</p>
      </PermissionPrompt>,
    );
    expect(await region()).toHaveTextContent("Nothing is recorded.");
    expect(getUserMedia).not.toHaveBeenCalled();
    await userEvent.click(allow());
    expect(getUserMedia).toHaveBeenCalledWith({ video: true, audio: false });
    expect(onGranted).toHaveBeenCalledWith(stream);
    expect(screen.getByText("You are on camera")).toBeInTheDocument();
    expect(screen.queryByRole("region")).toBeNull();
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("You have allowed the camera"),
    );
  });

  it("keeps the focus on Allow while the browser asks, and asks once", async () => {
    getUserMedia.mockReturnValue(new Promise(() => {}));
    render(<PermissionPrompt {...camera} />);
    await region();
    await userEvent.click(allow());
    await userEvent.click(allow());
    expect(allow()).toHaveAttribute("aria-busy", "true");
    expect(allow()).toHaveFocus();
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });

  it("shows the way back after a no, and no dead button", async () => {
    getUserMedia.mockImplementation(async () => {
      entries.camera?.become("denied");
      throw refusal();
    });
    const onDenied = vi.fn();
    render(<PermissionPrompt {...camera} onDenied={onDenied} />);
    await region();
    await userEvent.click(allow());
    expect((await screen.findAllByRole("listitem")).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByRole("button", { name: "Allow" })).toBeNull();
    expect(onDenied).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.getByRole("note")).toHaveFocus());
    await userEvent.click(screen.getByRole("button", { name: "Got it" }));
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("can ask again when the browser's question was only closed", async () => {
    getUserMedia.mockRejectedValue(refusal("Permission dismissed"));
    const onDenied = vi.fn();
    render(<PermissionPrompt {...camera} onDenied={onDenied} />);
    await region();
    await userEvent.click(allow());
    expect(await screen.findByText(/You can try again/)).toBeInTheDocument();
    expect(onDenied).not.toHaveBeenCalled();
    await userEvent.click(allow());
    expect(getUserMedia).toHaveBeenCalledTimes(2);
  });

  it("gives way when it is allowed in the browser's settings after a closed question", async () => {
    getUserMedia.mockRejectedValue(refusal("Permission dismissed"));
    render(<PermissionPrompt {...camera}>On</PermissionPrompt>);
    await region();
    await userEvent.click(allow());
    await screen.findByText(/You can try again/);
    act(() => entries.camera?.become("granted"));
    expect(await screen.findByText("On")).toBeInTheDocument();
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("doesn't take a camera that is missing for a no", async () => {
    getUserMedia.mockImplementation(async () => {
      entries.camera?.become("granted");
      throw new DOMException("No device", "NotFoundError");
    });
    const onError = vi.fn();
    render(<PermissionPrompt {...camera} onError={onError} />);
    await region();
    await userEvent.click(allow());
    expect(await screen.findByText(/Nothing came from the camera/)).toBeInTheDocument();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(allow()).toBeEnabled();
  });

  it("says why it can't work: no HTTPS, a frame, an iPhone without the home screen", async () => {
    install("isSecureContext", false, window);
    const { unmount } = render(<PermissionPrompt {...camera} />);
    expect(await region()).toHaveTextContent("https");
    unmount();
    install("isSecureContext", true, window);

    const top = vi.spyOn(window, "top", "get").mockReturnValue({
      get location(): Location {
        throw new DOMException("Blocked", "SecurityError");
      },
    } as Window);
    install("featurePolicy", { allowsFeature: () => false }, document);
    const second = render(<PermissionPrompt {...camera} />);
    expect(await region()).toHaveTextContent("shown inside another one");
    second.unmount();
    top.mockRestore();

    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("iPhone");
    render(<PermissionPrompt permission="notifications" title="News" />);
    expect(await screen.findByRole("region")).toHaveTextContent("Add to Home Screen");
    expect(screen.queryByRole("button", { name: "Allow" })).toBeNull();
  });

  it("is put off for a while with rememberAs", async () => {
    const { unmount } = render(<PermissionPrompt {...camera} rememberAs="ask-camera" />);
    await region();
    await userEvent.click(screen.getByRole("button", { name: "Not now" }));
    expect(screen.queryByRole("region")).toBeNull();
    unmount();
    render(<PermissionPrompt {...camera} rememberAs="ask-camera" />);
    await act(async () => {});
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("asks in a dialog that opens on a press and closes after a yes", async () => {
    getUserMedia.mockResolvedValue(new Stream());
    const onOpenChange = vi.fn();
    const { rerender } = render(<PermissionPrompt {...camera} variant="dialog" />);
    await act(async () => {});
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<PermissionPrompt {...camera} variant="dialog" open onOpenChange={onOpenChange} />);
    expect(await screen.findByRole("dialog", { name: "Let others see you" })).toBeInTheDocument();
    await userEvent.click(allow());
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "granted" }),
    );
  });

  it("lets a function draw all of it", async () => {
    render(
      <PermissionPrompt {...camera}>
        {({ state, request }) => (
          <button type="button" onClick={request}>
            {state}
          </button>
        )}
      </PermissionPrompt>,
    );
    getUserMedia.mockResolvedValue(new Stream());
    await userEvent.click(await screen.findByRole("button", { name: "prompt" }));
    expect(await screen.findByRole("button", { name: "granted" })).toBeInTheDocument();
  });

  it("isn't in a server's HTML before the browser has been looked at", () => {
    expect(renderToString(<PermissionPrompt {...camera} />)).not.toContain("Let others");
    expect(renderToString(<PermissionPrompt {...camera} state="prompt" />)).toContain("Let others");
  });

  it.each(["prompt", "denied", "unsupported"] as const)("has no violations: %s", async (state) => {
    const { container } = render(<PermissionPrompt {...camera} state={state} />);
    await act(async () => {});
    await expectNoA11yViolations(container);
  });
});

describe("usePermission", () => {
  it("follows the browser's settings while the page is open", async () => {
    const { result } = renderHook(() => usePermission("camera-and-microphone"));
    expect(result.current).toMatchObject({ state: "unknown", known: false });
    await waitFor(() => expect(result.current).toMatchObject({ state: "prompt", known: true }));
    act(() => entries.camera?.become("granted"));
    act(() => entries.microphone?.become("granted"));
    await waitFor(() => expect(result.current.state).toBe("granted"));
    act(() => entries.microphone?.become("denied"));
    await waitFor(() => expect(result.current.state).toBe("denied"));
  });

  it("knows nothing until asked where the browser has no list, and keeps the no it got", async () => {
    entries = {};
    getUserMedia.mockRejectedValue(refusal());
    const { result } = renderHook(() => usePermission("camera"));
    await waitFor(() => expect(result.current.known).toBe(true));
    expect(result.current.state).toBe("unknown");
    await act(async () => void (await result.current.request()));
    expect(result.current.state).toBe("denied");
    await act(async () => void window.dispatchEvent(new Event("focus")));
    expect(result.current.state).toBe("denied");
  });

  it("can ask for the clipboard again where the browser asks each time", async () => {
    install("clipboard", { readText: vi.fn().mockRejectedValue(refusal()) });
    const { result } = renderHook(() => usePermission("clipboard-read"));
    await waitFor(() => expect(result.current.known).toBe(true));
    let answer: unknown;
    await act(async () => {
      answer = await result.current.request();
    });
    expect(answer).toEqual({ state: "prompt" });
  });

  it("keeps the answer about one thing apart from another", async () => {
    let arrive = (_: Stream) => {};
    getUserMedia.mockReturnValueOnce(
      new Promise((done) => {
        arrive = done;
      }),
    );
    const { result, rerender } = renderHook(({ name }) => usePermission(name), {
      initialProps: { name: "camera" as "camera" | "microphone" },
    });
    await waitFor(() => expect(result.current.known).toBe(true));
    act(() => void result.current.request());
    expect(result.current.pending).toBe(true);
    rerender({ name: "microphone" });
    await waitFor(() => expect(result.current.state).toBe("prompt"));
    expect(result.current.pending).toBe(false);
    await act(async () => arrive(new Stream()));
    expect(result.current.state).toBe("prompt");
    getUserMedia.mockResolvedValue(new Stream());
    await act(async () => void (await result.current.request()));
    expect(getUserMedia).toHaveBeenLastCalledWith({ video: false, audio: true });
  });

  it("stops a stream that comes when nobody is left", async () => {
    let arrive = (_: Stream) => {};
    getUserMedia.mockReturnValue(
      new Promise((done) => {
        arrive = done;
      }),
    );
    const { result, unmount } = renderHook(() => usePermission("camera"));
    await act(async () => {});
    let answer: ReturnType<typeof result.current.request> | undefined;
    act(() => {
      answer = result.current.request();
    });
    unmount();
    arrive(new Stream());
    expect(await answer).toEqual({ state: "granted" });
    expect(stopTrack).toHaveBeenCalledTimes(1);
  });

  it("takes notifications from Notification, whatever the list says", async () => {
    const requestPermission = vi.fn().mockResolvedValue("default");
    install("Notification", { permission: "default", requestPermission }, window);
    const { result } = renderHook(() => usePermission("notifications"));
    await waitFor(() => expect(result.current.state).toBe("prompt"));
    let answer: unknown;
    await act(async () => {
      answer = await result.current.request();
    });
    expect(answer).toEqual({ state: "prompt" });
    install("Notification", { permission: "denied", requestPermission }, window);
    await act(async () => void window.dispatchEvent(new Event("focus")));
    expect(result.current.state).toBe("denied");
  });
});
