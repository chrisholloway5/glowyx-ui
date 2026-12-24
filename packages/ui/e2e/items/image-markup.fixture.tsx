// A markup over a picture that the test paints, in a place 500px wide.
import {
  ImageMarkup,
  type ImageMarkupActions,
  ImageMarkupCanvas,
  type ImageMarkupProps,
  ImageMarkupToolbar,
  useImageMarkup,
} from "glowyx-ui";
import { createRef } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

const actions = createRef<ImageMarkupActions>();

function State() {
  const { marks, status, selected } = useImageMarkup();
  return <output data-testid="state">{JSON.stringify({ marks, status, selected })}</output>;
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
const root = createRoot(document.getElementById("root")!);
flushSync(() => root.render(<p>No picture yet</p>));

/** All of it lime, with a secret in red from 400 by 200 that is 200 wide and 100 high. */
function paintSecret(): Promise<Blob> {
  const canvas = Object.assign(document.createElement("canvas"), { width: 1000, height: 500 });
  const context = canvas.getContext("2d") as CanvasRenderingContext2D;
  context.fillStyle = "lime";
  context.fillRect(0, 0, 1000, 500);
  context.fillStyle = "red";
  context.fillRect(400, 200, 200, 100);
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob as Blob)));
}

Object.assign(window, {
  actions,
  paintSecret,
  show: (props: Omit<ImageMarkupProps, "label">) =>
    root.render(
      <div id="place" style={{ width: 500, marginBottom: 2000 }}>
        <ImageMarkup {...(props as ImageMarkupProps)} label="Screenshot" actionsRef={actions}>
          <ImageMarkupToolbar />
          <ImageMarkupCanvas />
          <State />
        </ImageMarkup>
      </div>,
    ),
});
