import { CameraCapture, Field, FieldLabel } from "glowyx-ui";
import { useEffect, useState } from "react";

declare global {
  interface Window {
    streams: MediaStream[];
  }
}

/** Notes every stream that the page gets. */
function useStreams() {
  useEffect(() => {
    window.streams = [];
    const { mediaDevices } = navigator;
    const ask = MediaDevices.prototype.getUserMedia;
    mediaDevices.getUserMedia = async (constraints) => {
      const stream = await ask.call(mediaDevices, constraints);
      window.streams.push(stream);
      return stream;
    };
  }, []);
}

export function InAForm() {
  const [sent, setSent] = useState("");
  useStreams();
  return (
    <form
      data-glowyx-camera-capture=""
      style={{ width: 360, maxWidth: "100%" }}
      onSubmit={async (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const photo = data.get("badge") as File;
        const { width, height } = await createImageBitmap(photo);
        const other = data.getAll("badge").length;
        setSent(`${other} ${photo.name} ${photo.type} ${width === height} ${width > 300}`);
      }}
    >
      <Field name="badge">
        <FieldLabel>Badge</FieldLabel>
        <CameraCapture required guide="square" />
      </Field>
      <button type="submit">Send</button>
      <output data-testid="sent">{sent}</output>
    </form>
  );
}

/** As a dialog that keeps what is in it. */
export function Hidden() {
  const [open, setOpen] = useState(true);
  useStreams();
  return (
    <div data-glowyx-camera-capture="">
      <div hidden={!open} style={{ width: 360 }}>
        <CameraCapture />
      </div>
      <button type="button" onClick={() => setOpen((last) => !last)}>
        Hide
      </button>
    </div>
  );
}
