import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { exportImage } from "../../lib/image-export.js";
import { Button } from "./button.js";
import {
  type ImageCrop,
  ImageCropper,
  type ImageCropperActions,
  ImageCropperArea,
  type ImageCropperProps,
  ImageCropperRatios,
  ImageCropperRotation,
  ImageCropperZoom,
  useImageCropper,
} from "./image-cropper.js";

vi.mock("../../lib/image-export.js", async (load) => ({
  ...(await load<typeof import("../../lib/image-export.js")>()),
  exportImage: vi.fn(
    async (_source: unknown, { type = "image/webp" }) => new Blob(["x"], { type }),
  ),
}));

const own = Object.getOwnPropertyDescriptors(HTMLImageElement.prototype);
/** What the browser says of the pictures in the page, which jsdom doesn't load. */
function stub(values: { complete?: boolean; naturalWidth?: number; naturalHeight?: number }) {
  for (const [name, value] of Object.entries(values)) {
    Object.defineProperty(HTMLImageElement.prototype, name, {
      configurable: true,
      get: () => value,
    });
  }
}
beforeEach(() => stub({ complete: true, naturalWidth: 1200, naturalHeight: 800 }));
afterEach(() => {
  for (const name of ["complete", "naturalWidth", "naturalHeight"] as const) {
    Object.defineProperty(HTMLImageElement.prototype, name, own[name] as PropertyDescriptor);
  }
  vi.clearAllMocks();
});

let cropper: ReturnType<typeof useImageCropper>;
function Spy() {
  cropper = useImageCropper();
  return null;
}
const Cropper = ({ children, ...props }: Partial<ImageCropperProps>) => (
  <ImageCropper src="/photo.jpg" {...props}>
    <ImageCropperArea />
    <ImageCropperZoom />
    <ImageCropperRotation />
    <ImageCropperRatios />
    <Spy />
    {children}
  </ImageCropper>
);
/** Holds the crop itself, and keeps what it was asked for. */
function Held({ asked, refuse = false }: { asked: ImageCrop[]; refuse?: boolean }) {
  const [crop, setCrop] = useState({ x: 100, y: 100, width: 333, height: 333 });
  return (
    <Cropper
      crop={crop}
      onCropChange={(next) => {
        asked.push(next);
        if (!refuse) setCrop(next);
      }}
    />
  );
}
const start = { x: 0, y: 0, width: 200, height: 200 };
const Form = ({ src }: { src: string }) => (
  <form>
    <Cropper src={src} defaultCrop={start} defaultRotation={90} />
    <button type="reset">Start again</button>
  </form>
);
const Fields = ({ off }: { off: boolean }) => (
  <fieldset disabled={off}>
    <Cropper />
  </fieldset>
);
// By its label: Slider hides its thumb until it has measured it, which it never does here.
const range = (name: string) => screen.getByLabelText(name, { selector: "input" });
const part = (name: string) =>
  document.querySelector(`[data-slot=image-cropper-${name}]`) as HTMLElement;

it("begins with the largest part in the middle: a square under a frame, all of it in a selection", () => {
  const { unmount } = render(<Cropper />);
  expect(cropper.crop).toEqual({ x: 200, y: 0, width: 800, height: 800 });
  expect(cropper.zoom).toBe(1);
  // The picture is one and a half times as wide as the frame, and in its middle.
  expect(part("image").style).toMatchObject({ width: "150%", height: "100%", left: "50%" });
  unmount();
  render(<Cropper mode="selection" />);
  expect(cropper.crop).toEqual({ x: 0, y: 0, width: 1200, height: 800 });
  expect(document.querySelectorAll("[data-handle]")).toHaveLength(8);
});

it("moves with all four arrow keys from either slider, ten steps with Shift", () => {
  const onCropChange = vi.fn();
  const onCropCommitted = vi.fn();
  render(
    <Cropper
      defaultCrop={{ x: 400, y: 200, width: 400, height: 400 }}
      {...{ onCropChange, onCropCommitted }}
    />,
  );
  expect(cropper.crop).toEqual({ x: 400, y: 200, width: 400, height: 400 });
  for (const name of ["Left and right", "Up and down"]) {
    const { x = 0, y = 0 } = cropper.crop ?? {};
    fireEvent.keyDown(range(name), { key: "ArrowRight" });
    fireEvent.keyDown(range(name), { key: "ArrowDown" });
    expect(cropper.crop).toMatchObject({ x: x + 8, y: y + 8 });
    fireEvent.keyDown(range(name), { key: "ArrowLeft", shiftKey: true });
    fireEvent.keyDown(range(name), { key: "ArrowUp" });
    expect(cropper.crop).toMatchObject({ x: x - 72, y });
    expect(onCropCommitted).not.toHaveBeenCalled();
    fireEvent.keyUp(range(name), { key: "ArrowUp" });
    expect(onCropCommitted).toHaveBeenCalledExactlyOnceWith(cropper.crop);
    onCropCommitted.mockClear();
  }
  expect(onCropChange).toHaveBeenCalledTimes(8);
  expect(range("Left and right")).toHaveAttribute("aria-valuetext", "256 pixels from the left");
});

it("stops at the edges of the picture, and takes what a screen reader sets", () => {
  render(<Cropper defaultCrop={{ x: 0, y: 0, width: 400, height: 400 }} />);
  fireEvent.keyDown(range("Up and down"), { key: "ArrowUp" });
  expect(cropper.crop).toMatchObject({ x: 0, y: 0 });
  expect(range("Left and right")).toHaveAttribute("max", "800");
  fireEvent.change(range("Left and right"), { target: { value: "800" } });
  expect(cropper.crop).toMatchObject({ x: 800, y: 0 });
});

it("sizes a selection by keyboard, freely or with its ratio", () => {
  const start = { x: 100, y: 100, width: 400, height: 200 };
  const { unmount } = render(<Cropper mode="selection" defaultCrop={start} />);
  fireEvent.keyDown(range("Width"), { key: "ArrowRight" });
  fireEvent.keyDown(range("Width"), { key: "ArrowUp" });
  expect(cropper.crop).toEqual({ x: 100, y: 100, width: 408, height: 192 });
  unmount();
  render(<Cropper mode="selection" defaultCrop={start} defaultRatio={2} />);
  expect(screen.queryByRole("slider", { name: "Height" })).toBeNull();
  expect(document.querySelectorAll("[data-handle]")).toHaveLength(4);
  fireEvent.keyDown(range("Width"), { key: "ArrowDown" });
  expect(cropper.crop).toEqual({ x: 100, y: 100, width: 408, height: 204 });
});

it("zooms by its buttons round the middle, and stops where the result needs its pixels", () => {
  render(<Cropper minWidth={700} />);
  const closer = screen.getByRole("button", { name: "Zoom in" });
  expect(screen.queryByText(/Smallest size/)).toBeNull();
  fireEvent.click(closer);
  expect(cropper.crop).toEqual({ x: 250, y: 50, width: 700, height: 700 });
  expect(closer).toHaveAttribute("aria-disabled", "true");
  expect(screen.getByText("Smallest size: 700 by 700 pixels")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
  expect(cropper.crop).toEqual({ x: 200, y: 0, width: 800, height: 800 });
});

it("says that a picture has too few pixels, and gives all it has", () => {
  render(<Cropper minWidth={1000} ratio={1} />);
  expect(cropper.tooSmall).toBe(true);
  expect(cropper.crop).toMatchObject({ width: 800 });
  expect(
    screen.getByText("This picture is too small. It needs 1000 by 1000 pixels."),
  ).toBeVisible();
  expect(range("Zoom")).toBeDisabled();
});

it("says the size once the crop has settled", () => {
  vi.useFakeTimers();
  render(<Cropper />);
  act(() => vi.advanceTimersByTime(2000));
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
  act(() => cropper.zoomTo(2));
  act(() => vi.advanceTimersByTime(600));
  expect(screen.getByRole("status")).toHaveTextContent("Result: 400 by 400 pixels");
  vi.useRealTimers();
});

it("turns, straightens and mirrors, and comes back to where it was", () => {
  const onRotationChange = vi.fn();
  const onFlipChange = vi.fn();
  const start = { x: 0, y: 0, width: 300, height: 200 };
  render(
    <Cropper
      mode="selection"
      defaultCrop={start}
      onRotationChange={onRotationChange}
      onFlipChange={onFlipChange}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Turn right" }));
  expect(cropper).toMatchObject({
    rotation: 90,
    crop: { x: 600, y: 0, width: 200, height: 300 },
  });
  expect(onRotationChange).toHaveBeenCalledExactlyOnceWith(90);
  fireEvent.change(range("Straighten"), { target: { value: "10" } });
  expect(cropper.rotation).toBe(100);
  expect(range("Straighten")).toHaveAttribute("aria-valuetext", expect.stringMatching(/^10 deg/));
  act(() => cropper.rotateTo(0));
  act(() => cropper.mirror());
  expect(onFlipChange).toHaveBeenCalledExactlyOnceWith({ x: true, y: false });
  expect(cropper.crop?.x).toBeGreaterThan(850);
  act(() => cropper.mirror());
  act(() => cropper.reset());
  expect(cropper).toMatchObject({ rotation: 0, flip: { x: false, y: false }, crop: start });
});

it("changes the ratio by its buttons, and Free only for a selection", () => {
  const onRatioChange = vi.fn();
  const { unmount } = render(<Cropper onRatioChange={onRatioChange} />);
  expect(screen.queryByRole("button", { name: "Free" })).toBeNull();
  expect(screen.getByRole("button", { name: "1:1" })).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("button", { name: "16:9" }));
  expect(onRatioChange).toHaveBeenCalledExactlyOnceWith(16 / 9);
  expect(cropper.crop).toMatchObject({ width: 1200, height: 675 });
  // Pressed once more, it stays.
  fireEvent.click(screen.getByRole("button", { name: "16:9" }));
  expect(cropper.ratio).toBe(16 / 9);
  unmount();
  render(<Cropper mode="selection" />);
  expect(screen.getByRole("button", { name: "Free" })).toHaveAttribute("aria-pressed", "true");
});

it("leaves the crop to whoever holds it, in whole pixels, also when they refuse", () => {
  const asked: ImageCrop[] = [];
  const { unmount } = render(<Held asked={asked} />);
  act(() => cropper.zoomTo(1.7));
  act(() => cropper.zoomTo(1.7));
  // Asked for the same twice, it doesn't creep on by what was rounded.
  expect(asked).toHaveLength(1);
  expect(Object.values(asked[0] ?? {}).every(Number.isInteger)).toBe(true);
  expect(cropper.crop).toEqual(asked[0]);
  unmount();
  render(<Held asked={asked} refuse />);
  act(() => cropper.zoomTo(1.7));
  expect(cropper.crop).toEqual({ x: 100, y: 100, width: 333, height: 333 });
});

it("follows a rotation from outside with the part it had", () => {
  const { rerender } = render(<Cropper rotation={0} />);
  act(() => cropper.cropTo({ x: 0, y: 0, width: 200, height: 200 }));
  rerender(<Cropper rotation={90} />);
  expect(cropper.crop).toEqual({ x: 600, y: 0, width: 200, height: 200 });
  rerender(<Cropper rotation={0} />);
  expect(cropper.crop).toEqual({ x: 0, y: 0, width: 200, height: 200 });
});

it("takes what an empty field gives for no change of shape and no turn", () => {
  const onRatioChange = vi.fn();
  render(<Cropper onRatioChange={onRatioChange} defaultRatio={null} minWidth={Number.NaN} />);
  act(() => cropper.rotateTo(Number.NaN));
  act(() => cropper.shapeTo(Number.NaN));
  act(() => cropper.reset());
  expect(cropper).toMatchObject({ rotation: 0, ratio: 1 });
  expect(cropper.crop).toEqual({ x: 200, y: 0, width: 800, height: 800 });
  expect(onRatioChange).not.toHaveBeenCalled();
});

it("begins with a real circle, also as a selection", () => {
  render(<Cropper mode="selection" shape="circle" />);
  expect(cropper).toMatchObject({ ratio: 1, crop: { width: 800, height: 800 } });
});

it("doesn't zoom by the wheel in a fieldset that is disabled", () => {
  const { rerender } = render(<Fields off />);
  vi.spyOn(part("stage"), "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 100));
  const turn = () =>
    fireEvent.wheel(part("area"), { deltaY: -20, ctrlKey: true, clientX: 50, clientY: 50 });
  turn();
  expect(cropper.zoom).toBe(1);
  rerender(<Fields off={false} />);
  turn();
  expect(cropper.zoom).toBeGreaterThan(1.1);
});

it("begins anew with another picture, and when the form around it resets", async () => {
  const { rerender } = render(<Form src="/one.jpg" />);
  act(() => cropper.rotateTo(20));
  act(() => cropper.zoomTo(2));
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Start again" }));
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  expect(cropper).toMatchObject({ rotation: 90, crop: start });
  rerender(<Form src="/two.jpg" />);
  expect(cropper).toMatchObject({ status: "loading", crop: null });
  fireEvent.load(part("image"));
  // The first crop was meant for the first picture.
  expect(cropper).toMatchObject({ rotation: 0, crop: { x: 200, y: 0, width: 800, height: 800 } });
});

it("does nothing while it is disabled", () => {
  render(<Cropper disabled mode="selection" />);
  for (const slider of screen.getAllByRole("slider", { hidden: true }))
    expect(slider).toBeDisabled();
  for (const name of ["Zoom in", "Turn left", "1:1"]) {
    fireEvent.click(screen.getByRole("button", { name }));
  }
  expect(cropper).toMatchObject({ rotation: 0, crop: { width: 1200 } });
});

it("keeps its place while the picture loads, and offers another when it can't be shown", () => {
  stub({ complete: false });
  render(
    <ImageCropper src="/photo.heic">
      <ImageCropperArea errorAction={<Button>Choose another</Button>} />
      <ImageCropperZoom />
    </ImageCropper>,
  );
  expect(screen.getByText("Loading the picture")).toBeInTheDocument();
  expect(part("area")).toHaveAttribute("aria-busy", "true");
  expect(part("box")).toBeNull();
  stub({ complete: true });
  fireEvent.error(part("image"));
  expect(screen.getByText(/This picture can’t be shown/)).toBeVisible();
  expect(screen.getByRole("button", { name: "Choose another" })).toBeVisible();
  expect(range("Zoom")).toBeDisabled();
});

it("makes a file of the chosen part, named after the photo", async () => {
  const photo = new File(["x"], "Jo at the sea.HEIC", { type: "image/heic" });
  const make = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:photo");
  const free = vi.spyOn(URL, "revokeObjectURL").mockReturnValue(undefined);
  const actions = createRef<ImageCropperActions>();
  const { unmount } = render(
    <StrictMode>
      <Cropper src={photo} actionsRef={actions} defaultRotation={90} />
    </StrictMode>,
  );
  fireEvent.load(part("image"));
  act(() => cropper.zoomTo(2));
  const file = await actions.current?.getFile({ type: "image/jpeg", width: 256 });
  expect(file?.name).toBe("Jo at the sea.jpg");
  expect(exportImage).toHaveBeenCalledExactlyOnceWith(photo, {
    type: "image/jpeg",
    width: 256,
    crop: { x: 200, y: 400, width: 400, height: 400 },
    rotation: 90,
    flip: { x: false, y: false },
  });
  unmount();
  await new Promise((resolve) => setTimeout(resolve, 5));
  expect(free).toHaveBeenCalledTimes(make.mock.calls.length);
  make.mockRestore();
  free.mockRestore();
});

it("makes it from the element of a picture with an address, and rejects before it is there", async () => {
  const { unmount } = render(<Cropper />);
  const file = await cropper.getFile();
  expect(file.name).toBe("image.webp");
  expect(vi.mocked(exportImage).mock.calls[0]?.[0]).toBe(part("image"));
  unmount();
  stub({ complete: false });
  render(<Cropper />);
  await expect(cropper.getFile()).rejects.toMatchObject({ reason: "empty" });
});

it("takes other words, props, classes and refs, and renders on a server", () => {
  const root = createRef<HTMLElement>();
  const area = createRef<HTMLElement>();
  render(
    <ImageCropper ref={root} src="/a.jpg" id="crop" labels={{ area: "Bildausschnitt" }}>
      <ImageCropperArea ref={area} className="h-64" />
    </ImageCropper>,
  );
  expect(root.current).toHaveAttribute("id", "crop");
  expect(area.current).toBe(screen.getByRole("group", { name: "Bildausschnitt" }));
  expect(area.current).toHaveClass("h-64");
  expect(renderToString(<Cropper />)).toContain("Loading the picture");
});

it("says where its parts belong", () => {
  const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<ImageCropperZoom />)).toThrow(/belong inside one/);
  quiet.mockRestore();
});
