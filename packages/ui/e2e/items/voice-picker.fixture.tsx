import { Button, VoicePicker } from "glowyx-ui";
import { createRoot } from "react-dom/client";

/** Two seconds of a hum. */
function hum() {
  const samples = Uint8Array.from({ length: 16_000 }, (_, i) => 128 + 60 * Math.sin(i / 6));
  const head = ["RIFF", Uint32Array.of(36 + samples.length), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return URL.createObjectURL(
    new Blob([...head, ...format, "data", Uint32Array.of(samples.length), samples], {
      type: "audio/wav",
    }),
  );
}

const voices = Array.from({ length: 40 }, (_, i) => ({
  id: `${i}`,
  name: `Voice ${i + 1}`,
  lang: i % 2 ? "de-DE" : "en-GB",
  sampleUrl: i === 1 ? "https://glowyx.test/gone.mp3" : hum(),
}));

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <div style={{ padding: 40, width: 400 }}>
      <VoicePicker voices={voices} defaultValue="29" locale="en" />
      <Button>After</Button>
      <VoicePicker layout="grid" label="Cards" voices={voices.slice(0, 2)} locale="en" />
    </div>,
  );
