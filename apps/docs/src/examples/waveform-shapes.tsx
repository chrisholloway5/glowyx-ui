import { Waveform } from "glowyx-ui";

/** Yours come from audioPeaks, or from your server with the file. */
const peaks = Array.from({ length: 240 }, (_, i) =>
  Math.abs(Math.sin(i / 9) * Math.sin(i / 23) * (0.7 + 0.3 * Math.sin(i * 2.3))),
);

export default function WaveformShapes() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-8">
      <Waveform peaks={peaks} size="lg" label="A message of twelve seconds, as bars" />
      <Waveform peaks={peaks} size="lg" variant="mirror" barWidth={3} label="The same, mirrored" />
      <Waveform peaks={peaks} size="lg" variant="line" label="The same, as an outline" />
    </div>
  );
}
