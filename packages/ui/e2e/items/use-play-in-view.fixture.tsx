// A real film, which has only sound and is made here: what the browser says of its playing, and its own controls.
import { usePlayInView } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

/** Every engine plays it, also those that can't record a film. */
function makeSound(seconds: number) {
  const samples = new Uint8Array(8000 * seconds).fill(128);
  const { length } = samples;
  const head = ["RIFF", Uint32Array.of(36 + length), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return URL.createObjectURL(
    new Blob([...head, ...format, "data", Uint32Array.of(length), samples], { type: "audio/wav" }),
  );
}

function Page() {
  const video = useRef<HTMLVideoElement>(null);
  const { playing, resting, play, pause } = usePlayInView(video);
  const [src, setSrc] = useState<string>();
  useEffect(() => setSrc(makeSound(60)), []);
  return (
    <main style={{ height: 4000, paddingTop: 1500 }}>
      <div style={{ position: "fixed", top: 0 }}>
        <button type="button" onClick={playing ? pause : play}>
          {playing ? "Pause" : "Play"}
        </button>
        <output>{resting ?? "none"}</output>
      </div>
      <video ref={video} src={src} muted loop playsInline style={{ width: 320, height: 180 }} />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
