/** Below this, about -66 dB, there is only the hiss of a silent microphone. */
const SILENCE = 0.0005;

/** How many samples are read in one go. A few milliseconds even on a slow phone. */
const BLOCK = 2 ** 19;

const whole = (count: number) => (count >= 1 && Number.isFinite(count) ? Math.floor(count) : 0);

/** Not `Math.max(...values)`: that fails with a hundred thousand of them. */
const largest = (values: readonly number[]) =>
  values.reduce((most, value) => Math.max(most, value), 0);

/** Lets the page breathe. Not by a timer: in a tab in the background those wait for a second each. */
const pause = () =>
  new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });

async function decode(source: Blob | ArrayBuffer): Promise<AudioBuffer> {
  // A copy of a buffer: decoding takes it away from whoever holds it.
  const data = "arrayBuffer" in source ? await source.arrayBuffer() : source.slice(0);
  let context: OfflineAudioContext;
  try {
    // Two thirds less memory than at full rate, and a waveform looks the same.
    context = new OfflineAudioContext(1, 1, 16_000);
  } catch {
    context = new OfflineAudioContext(1, 1, 44_100);
  }
  return context.decodeAudioData(data);
}

/**
 * How loud a recording is from start to end, in `count` steps from 0 to 1: what a waveform draws. The
 * loudest step is 1, and silence stays 0.
 *
 * It decodes the whole sound, so an hour takes hundreds of megabytes. For anything long or shown
 * often, work the numbers out once and store them with the file. It rejects when the browser can't
 * read the sound.
 */
export async function audioPeaks(
  source: Blob | ArrayBuffer | AudioBuffer,
  count = 200,
): Promise<number[]> {
  const steps = whole(count);
  if (steps === 0) return [];
  const sound = "getChannelData" in source ? source : await decode(source);
  const channels = Array.from({ length: sound.numberOfChannels }, (_, i) =>
    sound.getChannelData(i),
  );

  const loudness: number[] = [];
  let read = 0;
  for (let step = 0; step < steps; step++) {
    const from = Math.floor((step * sound.length) / steps);
    // A sound shorter than the steps gives its samples more than once.
    const to = Math.min(
      sound.length,
      Math.max(from + 1, Math.floor(((step + 1) * sound.length) / steps)),
    );
    let sum = 0;
    for (const samples of channels) {
      for (let start = from; start < to; start += BLOCK) {
        const end = Math.min(to, start + BLOCK);
        for (let i = start; i < end; i++) sum += (samples[i] as number) ** 2;
        read += end - start;
        if (read < BLOCK) continue;
        read = 0;
        await pause();
      }
    }
    loudness.push(Math.sqrt(sum / Math.max(1, (to - from) * channels.length)));
  }

  const loudest = largest(loudness);
  // Three places are finer than a pixel, and keep a stored list short.
  return loudness.map((value) =>
    loudest < SILENCE ? 0 : Math.round((value / loudest) * 1000) / 1000,
  );
}

/**
 * The same waveform in another number of steps. With fewer, each keeps the loudest of its group, so no
 * peak is lost; with more, they repeat.
 */
export function resamplePeaks(peaks: readonly number[], count: number): number[] {
  if (peaks.length === 0) return [];
  const steps = whole(count);
  return Array.from({ length: steps }, (_, step) => {
    const from = Math.floor((step * peaks.length) / steps);
    const to = Math.max(from + 1, Math.floor(((step + 1) * peaks.length) / steps));
    return largest(peaks.slice(from, to));
  });
}
