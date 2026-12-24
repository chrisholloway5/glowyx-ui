"use client";

import {
  audioPeaks,
  MediaControls,
  MediaElement,
  MediaPlay,
  MediaPlayer,
  MediaTime,
  useMediaPlayer,
  useMediaState,
  useMediaTime,
  useObjectUrl,
  Waveform,
} from "glowyx-ui";
import { useEffect, useState } from "react";

/** A minute of waves, made here so that nothing has to be loaded. Yours is a file: src="/sea.mp3". */
function makeSound() {
  const samples = Uint8Array.from({ length: 480_000 }, (_, i) => {
    const swell = Math.sin(i / 14_000) ** 2 * (0.6 + 0.4 * Math.sin(i / 61_000));
    return 128 + (Math.random() - 0.5) * (12 + 150 * swell * Math.random());
  });
  const { length } = samples;
  const head = ["RIFF", Uint32Array.of(36 + length), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return new Blob([...head, ...format, "data", Uint32Array.of(length), samples], {
    type: "audio/wav",
  });
}

function Seek({ sound }: { sound: Blob }) {
  const { store } = useMediaPlayer();
  const time = useMediaTime(store, { every: 0 });
  const duration = useMediaState(store, (state) => state.duration);
  const [peaks, setPeaks] = useState<number[] | null>(null);

  useEffect(() => {
    let here = true;
    // Your server may have worked them out already. Without them the bar still works.
    audioPeaks(sound, 300)
      .then((found) => here && setPeaks(found))
      .catch(() => {});
    return () => {
      here = false;
    };
  }, [sound]);

  return (
    <div className="min-w-0 flex-1 px-2">
      <Waveform
        variant="mirror"
        peaks={peaks}
        value={time}
        duration={duration}
        onSeek={store.actions.seek}
      />
    </div>
  );
}

export default function WaveformPlayer() {
  const [sound] = useState(makeSound);

  return (
    <MediaPlayer label="Waves at Saltmere" surface="card" className="max-w-lg">
      <MediaElement kind="audio" src={useObjectUrl(sound)} />
      <MediaControls className="flex-nowrap">
        <MediaPlay variant="default" />
        <Seek sound={sound} />
        <MediaTime show="remaining" />
      </MediaControls>
    </MediaPlayer>
  );
}
