import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  createMediaStore,
  type MediaStore,
  useMediaState,
  useMediaTime,
} from "../../src/hooks/use-media-state.js";

/** Ten seconds of a quiet tone, as a WAV file: 8,000 samples a second of 8 bits. */
function tone(): string {
  const samples = Uint8Array.from({ length: 80_000 }, (_, i) => 128 + 20 * Math.sin(i / 3));
  const file = [
    "RIFF",
    Uint32Array.of(36 + samples.length),
    "WAVEfmt ",
    Uint32Array.of(16),
    Uint16Array.of(1, 1),
    Uint32Array.of(8000, 8000),
    Uint16Array.of(1, 8),
    "data",
    Uint32Array.of(samples.length),
    samples,
  ];
  return URL.createObjectURL(new Blob(file, { type: "audio/wav" }));
}

const src = tone();

function Controls({ store }: { store: MediaStore }) {
  const facts = useMediaState(store, ({ paused, duration, error }) => ({
    paused,
    duration,
    error,
  }));
  return (
    <>
      <button type="button" onClick={store.actions.toggle}>
        {facts.paused ? "Play" : "Pause"}
      </button>
      <button type="button" onClick={() => store.actions.seek(99)}>
        End
      </button>
      <output>{JSON.stringify({ ...facts, time: useMediaTime(store) })}</output>
    </>
  );
}

function App() {
  const [store] = useState(createMediaStore);
  const [broken] = useState(createMediaStore);
  const [late, setLate] = useState(false);
  useEffect(() => {
    // Long after the browser has given up on its source, as when a server drew the page.
    setTimeout(() => setLate(true), 500);
  }, []);
  return (
    <main>
      <section aria-label="Tone">
        <audio ref={store.attach} src={src}>
          <track kind="captions" />
        </audio>
        <Controls store={store} />
      </section>
      <section aria-label="Broken">
        <audio ref={late ? broken.attach : null}>
          <source src="data:audio/wav;base64,AAAA" />
          <track kind="captions" />
        </audio>
        <Controls store={broken} />
      </section>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
