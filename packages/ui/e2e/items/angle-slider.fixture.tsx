import { AngleSlider, AngleSliderValue } from "glowyx-ui";

export const Dials = () => (
  // Long enough to scroll.
  <main style={{ padding: 20, height: 3000 }}>
    <AngleSlider aria-label="Direction" size="lg">
      <AngleSliderValue />
    </AngleSlider>
    <br />
    <AngleSlider aria-label="Loudness" variant="knob" size="lg" max={100} defaultValue={50}>
      <AngleSliderValue input />
    </AngleSlider>
  </main>
);
