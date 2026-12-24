// Sounds that the page makes or records itself, one that is broken and one behind an address.
import { AudioPlayer } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function makeSound(seconds: number) {
  const samples = new Uint8Array(8000 * seconds).fill(128);
  const { length } = samples;
  const head = ["RIFF", Uint32Array.of(36 + length), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return URL.createObjectURL(
    new Blob([...head, ...format, "data", Uint32Array.of(length), samples], { type: "audio/wav" }),
  );
}

/** A second and a half of a hum, as a browser records it: the file doesn't know how long it is. */
async function record(): Promise<string> {
  const context = new AudioContext();
  await context.resume();
  const hum = context.createOscillator();
  const ear = context.createMediaStreamDestination();
  hum.connect(ear);
  hum.start();
  const recorder = new MediaRecorder(ear.stream);
  const parts: Blob[] = [];
  recorder.ondataavailable = ({ data }) => parts.push(data);
  const done = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });
  recorder.start();
  await new Promise((resolve) => setTimeout(resolve, 1500));
  recorder.stop();
  await done;
  await context.close();
  return URL.createObjectURL(new Blob(parts, { type: recorder.mimeType }));
}

const sound = makeSound(20);

function Scenes() {
  const [recording, setRecording] = useState<string>();
  const [there, setThere] = useState(true);
  return (
    <div>
      <div style={{ maxWidth: 600 }}>
        <button type="button" onClick={() => record().then(setRecording)}>
          Record
        </button>
        {recording && <AudioPlayer label="Recorded" src={recording} />}
        <button type="button" onClick={() => setThere(false)}>
          Leave
        </button>
        {there && <AudioPlayer label="Walk" subtitle="Mara" src={sound} />}
        <AudioPlayer
          label="Broken"
          subtitle="Mara"
          src="data:audio/wav;base64,bm90IGEgc291bmQ="
          duration={20}
        />
        <AudioPlayer label="Far" src="https://files.test/far.wav" duration={20} />
        <AudioPlayer layout="bubble" label="Voice" src={sound} duration={20} />
      </div>
      <AudioPlayer
        layout="bar"
        label="Below"
        subtitle="Mara"
        src={sound}
        onPrevious={() => {}}
        onNext={() => {}}
      />
    </div>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Scenes />);
