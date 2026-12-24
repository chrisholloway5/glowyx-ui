// Half a second of a tone, played by a button and by a script.
import { useSound } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    play: () => Promise<boolean>;
  }
}

function makeTone(): string {
  const samples = Uint8Array.from({ length: 4000 }, (_, i) => 128 + 40 * Math.sin(i / 3));
  const head = ["RIFF", Uint32Array.of(36 + 4000), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return URL.createObjectURL(new Blob([...head, ...format, "data", Uint32Array.of(4000), samples]));
}

const tone = makeTone();

function Bell() {
  const [heard, setHeard] = useState("");
  const { play } = useSound(tone);
  window.play = play;
  return (
    <button type="button" onClick={async () => setHeard(`${await play()}`)}>
      Ring {heard}
    </button>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Bell />);
