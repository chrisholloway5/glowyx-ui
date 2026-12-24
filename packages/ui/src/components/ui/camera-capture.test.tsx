import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MockIntersectionObserver } from "../../../test/observers.js";
import {
  CameraCapture,
  type CameraCaptureProps,
  type UseCameraReturn,
  useCamera,
} from "./camera-capture.js";
import { Field, FieldLabel } from "./field.js";

let settings: MediaTrackSettings = {};
let hasTorch = false;

class FakeTrack extends EventTarget {
  readyState = "live";
  applyConstraints = vi.fn(async () => {});
  getSettings = () => settings;
  getCapabilities = () => (hasTorch ? { torch: true } : {});
  stop() {
    this.readyState = "ended";
  }
  /** The camera is pulled out. */
  vanish() {
    this.stop();
    this.dispatchEvent(new Event("ended"));
  }
}
class FakeStream {
  tracks = [new FakeTrack()];
  getTracks = () => this.tracks;
  getVideoTracks = () => this.tracks;
}

let streams: FakeStream[] = [];
let cameras = 1;
const getUserMedia = vi.fn<(constraints: MediaStreamConstraints) => Promise<FakeStream>>();
const drawImage = vi.fn();
const fillRect = vi.fn();
const states = () => streams.map(({ tracks }) => tracks[0]?.readyState);
const refuse = (name: string) =>
  getUserMedia.mockImplementationOnce(async () => {
    throw new DOMException("no", name);
  });
const settle = () => act(async () => {});
const button = (name: string) => screen.getByRole("button", { name });
const none = (name: string) => screen.queryByRole("button", { name });

beforeEach(() => {
  streams = [];
  settings = {};
  hasTorch = false;
  cameras = 1;
  drawImage.mockReset();
  fillRect.mockReset();
  getUserMedia.mockReset().mockImplementation(async () => {
    const stream = new FakeStream();
    streams.push(stream);
    return stream;
  });
  const enumerateDevices = async () =>
    Array.from({ length: cameras }, (_, i) => ({ kind: "videoinput", deviceId: `cam-${i}` }));
  Object.defineProperty(navigator, "mediaDevices", {
    value: { getUserMedia, enumerateDevices },
    configurable: true,
  });
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue();
  vi.spyOn(HTMLMediaElement.prototype, "readyState", "get").mockReturnValue(4);
  vi.spyOn(HTMLVideoElement.prototype, "videoWidth", "get").mockReturnValue(1600);
  vi.spyOn(HTMLVideoElement.prototype, "videoHeight", "get").mockReturnValue(1200);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage,
    fillRect,
  } as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done, type) =>
    done(new Blob(["photo"], { type: type ?? "image/png" })),
  );
  vi.stubGlobal("createImageBitmap", async () => ({ width: 4000, height: 3000, close() {} }));
  URL.createObjectURL = () => "blob:photo";
  URL.revokeObjectURL = () => {};
});
afterEach(() => {
  Reflect.deleteProperty(navigator, "mediaDevices");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function start(props: CameraCaptureProps = {}) {
  const user = userEvent.setup();
  const view = render(<CameraCapture {...props} />);
  await user.click(button("Start camera"));
  await settle();
  return { ...view, user };
}

describe("CameraCapture", () => {
  it("asks for the camera on a press and not before, once also in StrictMode", async () => {
    render(
      <StrictMode>
        <CameraCapture />
      </StrictMode>,
    );
    await settle();
    expect(getUserMedia).not.toHaveBeenCalled();
    await userEvent.click(button("Start camera"));
    await settle();
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(getUserMedia.mock.lastCall?.[0]).toMatchObject({
      audio: false,
      video: { facingMode: { ideal: "user" } },
    });
    const video = screen.getByLabelText("Camera preview") as HTMLVideoElement;
    expect(video.srcObject).toBe(streams[0]);
    expect(video.muted).toBe(true);
    expect(video.playsInline).toBe(true);
    expect(button("Take photo")).toHaveFocus();
  });

  it("mirrors the preview and not the photo, asks if it is good, and turns the camera off", async () => {
    const onValueChange = vi.fn();
    const { user } = await start({ onValueChange });
    expect(screen.getByLabelText("Camera preview")).toHaveClass("-scale-x-100");
    await user.click(button("Take photo"));
    await settle();
    // All of the picture, from its own left to its own right.
    expect(drawImage).toHaveBeenCalledWith(
      expect.any(HTMLVideoElement),
      ...[0, 0, 1600, 1200],
      ...[0, 0, 1600, 1200],
    );
    expect(button("Use photo")).toHaveFocus();
    expect(screen.getByRole("img", { name: "Your photo" })).toHaveAttribute("src", "blob:photo");
    expect(onValueChange).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Photo taken"));

    await user.click(button("Use photo"));
    const photo = onValueChange.mock.lastCall?.[0] as File;
    expect([photo.name, photo.type]).toEqual(["photo.jpg", "image/jpeg"]);
    expect(states()).toEqual(["ended"]);
    expect(button("Take again")).toHaveFocus();

    await user.click(button("Remove"));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(button("Start camera")).toHaveFocus();
  });

  it("takes another one without asking for the camera again", async () => {
    const { user } = await start();
    await user.click(button("Take photo"));
    await settle();
    await user.click(button("Take again"));
    expect(button("Take photo")).toHaveFocus();
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(states()).toEqual(["live"]);
  });

  it("goes on for the next photo when its owner keeps the value at null", async () => {
    const onValueChange = vi.fn();
    const { user } = await start({ value: null, onValueChange });
    for (const times of [1, 2]) {
      await user.click(button("Take photo"));
      await settle();
      await user.click(button("Use photo"));
      expect(onValueChange).toHaveBeenCalledTimes(times);
      expect(button("Take photo")).toHaveFocus();
    }
    expect(states()).toEqual(["live"]);
  });

  it("cuts the photo to the guide and a margin, and makes it no larger than asked", async () => {
    const { user } = await start({ guide: "square", output: { maxSide: 500 } });
    expect(screen.getByText("Keep what matters in the square.")).toBeInTheDocument();
    await user.click(button("Take photo"));
    await settle();
    const [, x, y, width, height, , , outWidth, outHeight] = drawImage.mock.lastCall ?? [];
    expect([width, height]).toEqual([1156, 1156]);
    expect([x, y]).toEqual([222, 22]);
    expect([outWidth, outHeight]).toEqual([500, 500]);
  });

  it("waits for the first picture when somebody is quicker, and ends with the camera", async () => {
    const readyState = vi.spyOn(HTMLMediaElement.prototype, "readyState", "get").mockReturnValue(0);
    const width = vi.spyOn(HTMLVideoElement.prototype, "videoWidth", "get").mockReturnValue(0);
    const { user } = await start({ guide: "square" });
    await user.dblClick(button("Take photo"));
    expect(drawImage).not.toHaveBeenCalled();
    act(() => streams[0]?.tracks[0]?.vanish());
    await user.click(button("Try again"));
    await settle();
    await user.click(button("Take photo"));
    readyState.mockReturnValue(4);
    width.mockReturnValue(1600);
    fireEvent(screen.getByLabelText("Camera preview"), new Event("loadeddata"));
    await settle();
    expect(drawImage).toHaveBeenCalledTimes(1);
    expect(drawImage.mock.lastCall?.slice(3, 5)).toEqual([1156, 1156]);
  });

  it.each([
    ["NotAllowedError", /may not use the camera/],
    ["NotFoundError", /No camera was found/],
    ["NotReadableError", /Another app/],
    ["TypeError", /didn’t work/],
  ])("offers a file and another try after %s", async (name, text) => {
    refuse(name);
    const { user, container } = await start({ facing: "environment" });
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(button("Choose a file")).toBeEnabled();
    // On a phone this opens the camera app.
    expect(container.querySelector("input[type=file]")).toHaveAttribute("capture", "environment");
    expect(button("Try again")).toHaveFocus();
    await user.click(button("Try again"));
    await settle();
    expect(button("Take photo")).toHaveFocus();
  });

  it("offers only a file where there can be no camera", async () => {
    Reflect.deleteProperty(navigator, "mediaDevices");
    await start();
    expect(screen.getByText(/can’t be used on this page/)).toBeInTheDocument();
    expect(none("Try again")).toBeNull();
    expect(button("Choose a file")).toHaveFocus();
  });

  it("says when the camera has gone", async () => {
    await start();
    act(() => streams[0]?.tracks[0]?.vanish());
    expect(screen.getByText(/was disconnected/)).toBeInTheDocument();
    expect(button("Try again")).toHaveFocus();
  });

  it("takes a file instead, made as small as a photo, and says when it is none", async () => {
    const onValueChange = vi.fn();
    const { container } = render(<CameraCapture onValueChange={onValueChange} />);
    const input = container.querySelector("input[type=file]") as HTMLInputElement;
    expect(input).not.toHaveAttribute("capture");
    const file = new File(["x"], "receipt.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.click(await screen.findByRole("button", { name: "Use photo" }));
    expect(onValueChange.mock.lastCall?.[0]).toMatchObject({ name: "receipt.jpg" });
    expect(drawImage.mock.lastCall?.slice(-2)).toEqual([1920, 1440]);

    fireEvent.click(button("Remove"));
    vi.stubGlobal("createImageBitmap", async () => Promise.reject(new Error("no picture")));
    fireEvent.change(input, { target: { files: [file] } });
    expect(await screen.findByText(/can’t be shown/)).toBeInTheDocument();
  });

  it("turns the camera off when it goes, also when the answer comes after that", async () => {
    const { unmount } = await start();
    unmount();
    expect(states()).toEqual(["ended"]);

    const late = render(<CameraCapture />);
    fireEvent.click(button("Start camera"));
    late.unmount();
    await settle();
    expect(states()).toEqual(["ended", "ended"]);
  });

  it("turns the camera off when a dialog around it is hidden, and in a tab nobody sees", async () => {
    await start();
    const observer = [...MockIntersectionObserver.instances].at(-1);
    // jsdom gives no element a box, as a browser gives none to what is hidden.
    act(() => observer?.callback([], observer));
    expect(states()).toEqual(["ended"]);
    expect(button("Start camera")).toHaveFocus();

    vi.useFakeTimers();
    fireEvent.click(button("Start camera"));
    await settle();
    const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    fireEvent(document, new Event("visibilitychange"));
    act(() => vi.advanceTimersByTime(29_000));
    expect(states().at(-1)).toBe("live");
    act(() => vi.advanceTimersByTime(1000));
    expect(states().at(-1)).toBe("ended");
    visibility.mockRestore();
  });

  it("stops the first camera before it asks for the second", async () => {
    cameras = 2;
    settings = { facingMode: "user" };
    const onFacingChange = vi.fn();
    const { user } = await start({ onFacingChange });
    let first: string | undefined = "not asked";
    getUserMedia.mockImplementationOnce(async () => {
      first = states()[0];
      const stream = new FakeStream();
      streams.push(stream);
      return stream;
    });
    settings = { facingMode: "environment" };
    await user.click(button("Switch camera"));
    await settle();
    expect(first).toBe("ended");
    expect(onFacingChange).toHaveBeenCalledWith("environment");
    expect(getUserMedia.mock.lastCall?.[0]).toMatchObject({
      video: { facingMode: { ideal: "environment" } },
    });
    expect(screen.getByLabelText("Camera preview")).not.toHaveClass("-scale-x-100");
    expect(button("Switch camera")).toHaveFocus();
  });

  it("takes a computer's cameras in turn, which don't say where they look", async () => {
    cameras = 2;
    settings = { deviceId: "cam-0" };
    const { user } = await start();
    await user.click(button("Switch camera"));
    await settle();
    expect(getUserMedia.mock.lastCall?.[0]).toMatchObject({
      video: { deviceId: { exact: "cam-1" } },
    });
  });

  it("takes any camera again once the chosen one has been pulled out", async () => {
    cameras = 2;
    settings = { deviceId: "cam-0" };
    const { user } = await start();
    await user.click(button("Switch camera"));
    await settle();
    act(() => streams[1]?.tracks[0]?.vanish());
    await user.click(button("Try again"));
    await settle();
    expect(getUserMedia).toHaveBeenCalledTimes(3);
    expect(getUserMedia.mock.lastCall?.[0]).toMatchObject({
      video: { facingMode: { ideal: "user" } },
    });
    expect(states()).toEqual(["ended", "ended", "live"]);
  });

  it("offers to switch a camera of the app's own only where the app hears of it", () => {
    const camera: UseCameraReturn = {
      status: "live",
      error: null,
      stream: new FakeStream() as unknown as MediaStream,
      devices: [{}, {}] as MediaDeviceInfo[],
      torch: null,
      start: vi.fn(),
      stop: vi.fn(),
      setTorch: vi.fn(),
      takePhoto: vi.fn(),
      videoRef: vi.fn(),
    };
    const onFacingChange = vi.fn();
    settings = { facingMode: "user" };
    const { rerender } = render(<CameraCapture camera={camera} />);
    expect(none("Switch camera")).toBeNull();
    rerender(<CameraCapture camera={camera} onFacingChange={onFacingChange} />);
    fireEvent.click(button("Switch camera"));
    expect(onFacingChange).toHaveBeenCalledWith("environment");
    // It keeps the button, and with it the focus, until the other one is there.
    rerender(
      <CameraCapture
        camera={{ ...camera, status: "asking", stream: null }}
        onFacingChange={onFacingChange}
      />,
    );
    expect(button("Switch camera")).toBeInTheDocument();
    // A computer's cameras don't say which way they look, so nobody could be told.
    settings = {};
    rerender(<CameraCapture camera={{ ...camera }} onFacingChange={onFacingChange} />);
    expect(none("Switch camera")).toBeNull();
  });

  it("puts white behind a drawing that becomes a JPEG because the browser writes no WebP", async () => {
    vi.mocked(HTMLCanvasElement.prototype.toBlob).mockImplementation((done, type) =>
      done(new Blob(["x"], { type: type === "image/webp" ? "image/png" : (type as string) })),
    );
    const { container } = render(<CameraCapture output={{ type: "image/webp" }} />);
    fireEvent.change(container.querySelector("input[type=file]") as Element, {
      target: { files: [new File(["x"], "logo.png", { type: "image/png" })] },
    });
    await screen.findByRole("button", { name: "Use photo" });
    expect(fillRect).toHaveBeenCalledTimes(1);
  });

  it("has a switch for the light where the camera has one", async () => {
    await start();
    expect(none("Light")).toBeNull();
    hasTorch = true;
    act(() => streams[0]?.tracks[0]?.vanish());
    fireEvent.click(button("Try again"));
    await settle();
    fireEvent.click(button("Light"));
    await settle();
    expect(streams[1]?.tracks[0]?.applyConstraints).toHaveBeenCalledWith({
      advanced: [{ torch: true }],
    });
    expect(button("Light")).toHaveAttribute("aria-pressed", "true");
  });

  it("counts down, and can be stopped", async () => {
    await start({ countdown: 3 });
    vi.useFakeTimers();
    fireEvent.click(button("Take photo"));
    act(() => vi.advanceTimersByTime(100));
    expect(screen.getByRole("status")).toHaveTextContent("Photo in 3 seconds");
    act(() => vi.advanceTimersByTime(900));
    expect(screen.getByText("2")).toBeInTheDocument();
    fireEvent.click(button("Cancel"));
    await act(async () => vi.advanceTimersByTimeAsync(5000));
    expect(drawImage).not.toHaveBeenCalled();

    fireEvent.click(button("Take photo"));
    for (const _ of [3, 2, 1]) await act(async () => vi.advanceTimersByTimeAsync(1000));
    await settle();
    expect(drawImage).toHaveBeenCalledTimes(1);
    expect(button("Use photo")).toBeInTheDocument();
  });

  it("belongs to its field: name, required, disabled, and a reset", async () => {
    const photo = new File(["x"], "me.jpg", { type: "image/jpeg" });
    const { container, rerender } = render(
      <form>
        <Field name="portrait">
          <FieldLabel>Your picture</FieldLabel>
          <CameraCapture required />
        </Field>
        <button type="reset">Reset</button>
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect(screen.getByRole("group", { name: "Your picture" })).toBeInTheDocument();
    expect(form.checkValidity()).toBe(false);
    fireEvent.change(container.querySelector("input[type=file]") as Element, {
      target: { files: [photo] },
    });
    fireEvent.click(await screen.findByRole("button", { name: "Use photo" }));
    expect(form.checkValidity()).toBe(true);
    fireEvent.click(button("Reset"));
    await waitFor(() => expect(button("Start camera")).toBeInTheDocument());

    rerender(<CameraCapture disabled />);
    expect(button("Start camera")).toBeDisabled();
    expect(button("Choose a file")).toBeDisabled();
  });

  it("shows a photo it is given, and what the page offers in place of a file", () => {
    const photo = new File(["x"], "me.jpg", { type: "image/jpeg" });
    const { rerender } = render(<CameraCapture value={photo} />);
    expect(screen.getByRole("img", { name: "Your photo" })).toBeInTheDocument();
    rerender(<CameraCapture value={null} fallback={<a href="/post">Send it by post</a>} />);
    expect(screen.getByRole("link", { name: "Send it by post" })).toBeInTheDocument();
    expect(none("Choose a file")).toBeNull();
  });

  it("renders on a server", () => {
    expect(renderToString(<CameraCapture guide="face" />)).toContain("Start camera");
  });
});

function Scanner() {
  const { status, error, start, takePhoto, videoRef } = useCamera({ facing: "environment" });
  const [name, setName] = useState("");
  return (
    <>
      <video ref={videoRef} muted />
      <button type="button" onClick={start}>
        {error ?? status}
      </button>
      <button
        type="button"
        onClick={() =>
          takePhoto({ type: "image/webp", crop: { x: 10, y: 20, width: 100, height: 50 } }).then(
            (file) => setName(file.name),
            (error: Error) => setName(error.message),
          )
        }
      >
        Photo
      </button>
      <output>{name}</output>
    </>
  );
}

describe("useCamera", () => {
  it("works with a video of your own, and says when there is nothing to photograph", async () => {
    render(<Scanner />);
    fireEvent.click(button("Photo"));
    await settle();
    expect(screen.getByRole("status")).toHaveTextContent("needs a camera that is live");
    fireEvent.click(button("idle"));
    await settle();
    fireEvent.click(button("Photo"));
    await settle();
    expect(screen.getByRole("status")).toHaveTextContent("photo.webp");
    expect(drawImage.mock.lastCall?.slice(1)).toEqual([10, 20, 100, 50, 0, 0, 100, 50]);
    expect(button("live")).toBeInTheDocument();
  });
});
