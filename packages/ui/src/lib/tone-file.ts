const RATE = 8000;

const made = new Map<string, string>();

/**
 * The address of a short, soft tone, made here so that no file has to be loaded for it: `pitch` in
 * Hertz, `length` in seconds.
 */
export function toneFile(pitch: number, length: number): string {
  const key = `${pitch} ${length}`;
  const known = made.get(key);
  if (known) return known;
  const count = Math.round(RATE * length);
  let samples = "";
  for (let index = 0; index < count; index++) {
    const at = index / RATE;
    // It swells for a few milliseconds and fades out, or it would click at both ends.
    const loudness = Math.min(1, at / 0.005) * (1 - index / count) ** 1.5;
    const wave = Math.sin(2 * Math.PI * pitch * at);
    samples += String.fromCharCode(Math.round(128 + 110 * loudness * wave));
  }
  const word = (value: number, bytes: number) =>
    Array.from({ length: bytes }, (_, byte) =>
      String.fromCharCode((value >> (8 * byte)) & 255),
    ).join("");
  // One channel with 8 bits for each sample.
  const format = word(16, 4) + word(1, 2) + word(1, 2) + word(RATE, 4) + word(RATE, 4);
  const head = `WAVEfmt ${format}${word(1, 2)}${word(8, 2)}data${word(count, 4)}`;
  const file = `RIFF${word(head.length + count, 4)}${head}${samples}`;
  const address = `data:audio/wav;base64,${btoa(file)}`;
  made.set(key, address);
  return address;
}
