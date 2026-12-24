import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { type AudioLevelSource, useAudioLevel } from "../../src/hooks/use-audio-level.js";

declare global {
  interface Window {
    /** What each meter said last, by its name: the level, and which band is loudest. */
    heard: Record<string, { level: number; loudest: number }>;
    renders: number;
    contexts: AudioContext[];
  }
}
window.heard = {};
window.renders = 0;
window.contexts = [];
window.AudioContext = class extends AudioContext {
  constructor() {
    super();
    window.contexts.push(this);
  }
};

function Meter({ name, source }: { name: string; source: AudioLevelSource | null }) {
  window.renders++;
  const level = useAudioLevel(source, { bands: 8 });
  useEffect(
    () =>
      level.subscribe((level, bands) => {
        window.heard[name] = { level, loudest: bands.indexOf(Math.max(...bands)) };
      }),
    [level, name],
  );
  return null;
}

const RATE = 16_000;

/** Ten seconds of one tone, as a file. */
function toneFile(pitch: number): string {
  const samples = Int16Array.from(
    { length: RATE * 10 },
    (_, i) => Math.sin((2 * Math.PI * pitch * i) / RATE) * 0.3 * 32767,
  );
  const head = new DataView(new ArrayBuffer(44));
  const write = (at: number, word: string) => {
    for (const [i, letter] of [...word].entries()) head.setUint8(at + i, letter.charCodeAt(0));
  };
  write(0, "RIFF");
  head.setUint32(4, 36 + samples.byteLength, true);
  write(8, "WAVEfmt ");
  head.setUint32(16, 16, true);
  head.setUint16(20, 1, true);
  head.setUint16(22, 1, true);
  head.setUint32(24, RATE, true);
  head.setUint32(28, RATE * 2, true);
  head.setUint16(32, 2, true);
  head.setUint16(34, 16, true);
  write(36, "data");
  head.setUint32(40, samples.byteLength, true);
  return URL.createObjectURL(new Blob([head, samples], { type: "audio/wav" }));
}

const file = toneFile(150);

function App() {
  const player = useRef<HTMLAudioElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [meters, setMeters] = useState(true);
  /** A high tone in a stream, as a microphone would give it. */
  const start = () => {
    const audio = new AudioContext();
    const tone = new OscillatorNode(audio, { frequency: 5000 });
    const out = audio.createMediaStreamDestination();
    tone.connect(out);
    tone.start();
    setStream(out.stream);
  };
  return (
    <main>
      <button type="button" onClick={start}>
        Tone
      </button>
      <button type="button" onClick={() => setMeters(false)}>
        Close
      </button>
      <output>{stream?.getAudioTracks()[0]?.readyState}</output>
      {/* biome-ignore lint/a11y/useMediaCaption: a tone has no words. */}
      <audio ref={player} controls src={file} />
      {meters && (
        <>
          <Meter name="player" source={player} />
          <Meter name="player too" source={player} />
          <Meter name="stream" source={stream} />
        </>
      )}
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
