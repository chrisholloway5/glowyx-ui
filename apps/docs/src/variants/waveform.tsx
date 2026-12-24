"use client";

import { LiveWaveform, Waveform } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type waveform from "../content/items/waveform.ts";

const peaks = Array.from({ length: 120 }, (_, i) =>
  Math.abs(Math.sin(i / 6) * Math.sin(i / 17) * (0.75 + 0.25 * Math.sin(i * 2.3))),
);

/** Somebody who speaks without end. */
const voice = () => Math.abs(Math.sin(performance.now() / 150) * Math.sin(performance.now() / 900));

export default function WaveformVariant({ state, ...props }: CombinationOf<typeof waveform>) {
  return (
    <div className="w-60 max-w-full">
      {state === "live" ? (
        <LiveWaveform {...props} level={voice} />
      ) : (
        <Waveform
          {...props}
          peaks={state === "empty" ? null : peaks}
          {...(state === "playing" && { value: 48, duration: 120, onSeek: () => {} })}
        />
      )}
    </div>
  );
}
