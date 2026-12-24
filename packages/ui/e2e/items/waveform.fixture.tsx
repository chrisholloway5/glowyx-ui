// A waveform to seek in, one with a height of its own, and a live one that can leave the screen.
import { LiveWaveform, Waveform } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const peaks = Array.from({ length: 500 }, (_, i) => (i % 5 === 0 ? 1 : 0.2));

declare global {
  interface Window {
    asked: number;
  }
}
window.asked = 0;
const level = () => {
  window.asked += 1;
  return 0.8;
};

function Scenes() {
  const [time, setTime] = useState(0);
  return (
    <div style={{ width: 400 }}>
      <Waveform peaks={peaks} value={time} duration={200} onSeek={setTime} />
      <output>{Math.round(time)}</output>
      <Waveform peaks={peaks} duration={200} ruler style={{ height: 120 }} data-testid="tall" />
      <LiveWaveform level={level} />
      <div style={{ height: 3000 }} />
    </div>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Scenes />);
