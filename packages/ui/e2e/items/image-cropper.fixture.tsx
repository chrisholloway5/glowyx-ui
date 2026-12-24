// A cropper for a picture that the test paints, in a place 400px wide, or in a dialog that opens over
// the page. What it chose, and what it makes of it, can be asked of the window.
import {
  Dialog,
  DialogContent,
  DialogTitle,
  ImageCropper,
  type ImageCropperActions,
  ImageCropperArea,
  type ImageCropperProps,
  ImageCropperZoom,
  useImageCropper,
} from "glowyx-ui";
import { createRef } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

const actions = createRef<ImageCropperActions>();

function State() {
  const { crop, zoom, status } = useImageCropper();
  return <output>{JSON.stringify({ crop, zoom, status })}</output>;
}

const Cropper = (props: ImageCropperProps) => (
  <ImageCropper actionsRef={actions} {...props}>
    <ImageCropperArea />
    <ImageCropperZoom />
    <State />
  </ImageCropper>
);

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
const root = createRoot(document.getElementById("root")!);
flushSync(() => root.render(<p>No picture yet</p>));

/** A picture with a colour in each quarter: red and lime above, blue and yellow below. */
function paintQuarters(width: number, height: number, type = "image/png"): Promise<Blob> {
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  const context = canvas.getContext("2d") as CanvasRenderingContext2D;
  ["red", "lime", "blue", "yellow"].forEach((color, at) => {
    context.fillStyle = color;
    context.fillRect(((at % 2) * width) / 2, ((at >> 1) * height) / 2, width / 2, height / 2);
  });
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob as Blob), type, 1));
}

Object.assign(window, {
  paintQuarters,
  actions,
  show: (props: ImageCropperProps, isInDialog = false) =>
    root.render(
      isInDialog ? (
        <Dialog defaultOpen>
          <DialogContent>
            <DialogTitle>Choose the part to show</DialogTitle>
            <Cropper {...props} />
          </DialogContent>
        </Dialog>
      ) : (
        <div id="place" style={{ width: 400, marginBottom: 2000 }}>
          <Cropper {...props} />
        </div>
      ),
    ),
});
