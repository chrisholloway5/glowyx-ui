import { AudioRecorder, Field, FieldLabel } from "glowyx-ui";
import { useEffect, useState } from "react";

declare global {
  interface Window {
    microphones: MediaStream[];
  }
}

/** Notes every stream that the page gets. */
function useMicrophones() {
  useEffect(() => {
    window.microphones = [];
    const { mediaDevices } = navigator;
    const ask = MediaDevices.prototype.getUserMedia;
    mediaDevices.getUserMedia = async (constraints) => {
      const stream = await ask.call(mediaDevices, constraints);
      window.microphones.push(stream);
      return stream;
    };
  }, []);
}

export function InAForm() {
  const [sent, setSent] = useState("");
  useMicrophones();
  return (
    <form
      style={{ width: 360, maxWidth: "100%" }}
      onSubmit={(event) => {
        event.preventDefault();
        const all = new FormData(event.currentTarget).getAll("answer");
        const sound = all[0] as File;
        setSent(`${all.length} ${sound.name} ${sound.type} ${sound.size > 500}`);
      }}
    >
      <Field name="answer">
        <FieldLabel>Your answer</FieldLabel>
        <AudioRecorder required />
      </Field>
      <button type="submit">Send</button>
      <output data-testid="sent">{sent}</output>
    </form>
  );
}

/** As a tab that keeps what is in it. */
export function Hidden() {
  const [open, setOpen] = useState(true);
  useMicrophones();
  return (
    <>
      <div hidden={!open} style={{ width: 360 }}>
        <AudioRecorder />
      </div>
      <button type="button" onClick={() => setOpen((last) => !last)}>
        Other tab
      </button>
    </>
  );
}

export function Both() {
  return (
    <div style={{ display: "grid", gap: 16, width: 288 }}>
      <AudioRecorder aria-label="Bar" maxDuration={8} />
      <AudioRecorder aria-label="Card" layout="card" />
    </div>
  );
}
