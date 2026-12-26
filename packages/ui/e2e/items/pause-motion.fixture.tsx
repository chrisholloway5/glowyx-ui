// Everything that loops, in one scope. pause-motion.spec.ts stops it.
import {
  Aurora,
  Beams,
  Marquee,
  MotionScope,
  Particles,
  PauseMotionButton,
  PulseRing,
  RotatingText,
  ShimmerText,
  Waves,
} from "glowyx-ui";

const Moving = () => (
  <div style={{ position: "relative", isolation: "isolate", height: 420, width: 600 }}>
    <Aurora />
    <Beams />
    <Waves />
    <Particles />
    <Marquee>
      <span>Harbour</span>
      <span>Old mill</span>
      <span>Market hall</span>
    </Marquee>
    <p>
      <ShimmerText>Reading</ShimmerText>
      <RotatingText words={["slowly", "aloud", "twice"]} />
    </p>
    <PulseRing>1</PulseRing>
  </div>
);

export function Page() {
  return (
    <MotionScope>
      <PauseMotionButton />
      <Moving />
    </MotionScope>
  );
}

export function Remembered() {
  return (
    <MotionScope storageKey="e2e-motion">
      <PauseMotionButton />
      <Moving />
    </MotionScope>
  );
}
