/** How much of a code may be lost or covered and still be read: about 7, 15, 25 or 30%. */
export type QrLevel = "L" | "M" | "Q" | "H";

export interface QrMatrix {
  /** How many squares it is wide and high, without the empty edge of four that readers need around it. */
  size: number;
  /** 1 to 40, which stands for the size: 21 to 177 squares. */
  version: number;
  /** The level it has, which `boost` may have raised. */
  level: QrLevel;
  /** Whether a square is dark, counted from the top left. `false` for those outside. */
  get(x: number, y: number): boolean;
  /** All dark squares as the `d` of one SVG path, one unit for a square. */
  path: string;
}

export interface EncodeQrOptions {
  /** The least level. Default "M". */
  level?: QrLevel | undefined;
  /** The smallest version, 1 to 40, so that codes of different texts come out the same size. Default 1. */
  minVersion?: number | undefined;
  /** Whether to raise the level when the code stays the same size. Default true. */
  boost?: boolean | undefined;
}

/*
 * The standard is ISO/IEC 18004. Its words for things: a module is a square, a codeword a byte, and
 * the mask is the pattern that turns some squares over, so that no large areas have one colour.
 */

const levels = ["L", "M", "Q", "H"] as const;

// For each version from 1: the correction bytes of a block, and how many blocks there are.
const correction = {
  L: [
    7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30,
    26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
  M: [
    10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28,
    28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
  ],
  Q: [
    13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30,
    30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
  H: [
    17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30,
    30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  ],
};
const blocks = {
  L: [
    1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15,
    16, 17, 18, 19, 19, 20, 21, 22, 24, 25,
  ],
  M: [
    1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25,
    26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49,
  ],
  Q: [
    1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34,
    35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68,
  ],
  H: [
    1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37,
    40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81,
  ],
};

/** The bytes a version holds, data and correction together. */
function totalBytes(version: number): number {
  let squares = (16 * version + 128) * version + 64;
  if (version > 1) {
    const marks = Math.floor(version / 7) + 2;
    squares -= (25 * marks - 10) * marks - 55;
  }
  if (version > 6) squares -= 36;
  return squares >> 3;
}

/** One of the two numbers a level has for a version. */
const at = (list: readonly number[], version: number) => list[version - 1] as number;

const dataBytes = (version: number, level: QrLevel) =>
  totalBytes(version) - at(correction[level], version) * at(blocks[level], version);

// ---- The text as bits.

const alphanumeric = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";

/** The three ways to write text, with the bits that hold the length of a piece in small, middle and large codes. */
const modes = [
  { mark: 1, lengthBits: [10, 12, 14] }, // Digits: three in 10 bits.
  { mark: 2, lengthBits: [9, 11, 13] }, // The signs above: two in 11 bits.
  { mark: 4, lengthBits: [8, 16, 16] }, // Bytes of UTF-8.
] as const;
type Mode = 0 | 1 | 2;

/** What a character takes in a mode, in sixths of a bit, so that a third and a half are whole numbers. */
function cost(character: string, mode: Mode): number {
  if (mode === 0) return character >= "0" && character <= "9" ? 20 : Infinity;
  if (mode === 1) return alphanumeric.includes(character) ? 33 : Infinity;
  const code = character.codePointAt(0) as number;
  return 48 * (code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4);
}

/**
 * The text cut into pieces of one mode each, so that all of it takes the fewest bits. For every
 * character and every mode it keeps the cheapest way to get there, then walks back from the end.
 */
function cut(characters: readonly string[], range: number): { mode: Mode; text: string }[] {
  const start = modes.map(({ lengthBits }) => (4 + (lengthBits[range] as number)) * 6);
  let best = start;
  // For each character: the mode it is written in when the next one's is known.
  const before = characters.map((character) => {
    const here = best.map((bits, mode) => bits + cost(character, mode as Mode));
    const from = [0, 1, 2] as Mode[];
    best = here.map((bits, to) => {
      let least = bits;
      for (const mode of [0, 1, 2] as const) {
        // A piece ends on a whole bit.
        const changed = Math.ceil((here[mode] as number) / 6) * 6 + (start[to] as number);
        if (changed < least) {
          least = changed;
          from[to] = mode;
        }
      }
      return least;
    });
    return from;
  });

  let mode = best.indexOf(Math.min(...best)) as Mode;
  const pieces: { mode: Mode; text: string }[] = [];
  for (let i = characters.length - 1; i >= 0; i--) {
    mode = before[i]?.[mode] as Mode;
    const character = characters[i] as string;
    if (pieces[0]?.mode === mode) pieces[0].text = character + pieces[0].text;
    else pieces.unshift({ mode, text: character });
  }
  return pieces;
}

type Bits = number[];

function push(bits: Bits, value: number, length: number) {
  for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
}

function writeText(characters: readonly string[], range: number): Bits {
  const bits: Bits = [];
  for (const { mode, text } of cut(characters, range)) {
    const bytes = mode === 2 ? new TextEncoder().encode(text) : undefined;
    push(bits, modes[mode].mark, 4);
    push(bits, (bytes ?? text).length, modes[mode].lengthBits[range] as number);
    if (bytes) for (const byte of bytes) push(bits, byte, 8);
    else if (mode === 0) {
      for (let i = 0; i < text.length; i += 3) {
        const digits = text.slice(i, i + 3);
        push(bits, Number(digits), digits.length * 3 + 1);
      }
    } else {
      for (let i = 0; i < text.length; i += 2) {
        const [first = 0, second] = [...text.slice(i, i + 2)].map((c) => alphanumeric.indexOf(c));
        if (second === undefined) push(bits, first, 6);
        else push(bits, first * 45 + second, 11);
      }
    }
  }
  return bits;
}

/** The bits as bytes, filled up to the length that the code has room for. */
function fill(bits: Bits, length: number): number[] {
  push(bits, 0, Math.min(4, length * 8 - bits.length)); // Says that the text ends here.
  push(bits, 0, -bits.length & 7);
  for (let pad = 0xec; bits.length < length * 8; pad ^= 0xec ^ 0x11) push(bits, pad, 8);
  return Array.from({ length }, (_, i) =>
    bits.slice(i * 8, i * 8 + 8).reduce((byte, bit) => byte * 2 + bit, 0),
  );
}

// ---- The bytes that correct errors: Reed and Solomon's code over the 256 numbers of a byte.

/** The product of two bytes in that field. */
function multiply(a: number, b: number): number {
  let product = 0;
  for (let i = 7; i >= 0; i--) {
    product = (product << 1) ^ ((product >>> 7) * 0x11d);
    if ((b >>> i) & 1) product ^= a;
  }
  return product;
}

/** Without its first factor, which is always 1. */
function divisorOf(degree: number): number[] {
  const divisor: number[] = Array.from({ length: degree }, (_, i) => (i === degree - 1 ? 1 : 0));
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      divisor[j] = multiply(divisor[j] as number, root) ^ (divisor[j + 1] ?? 0);
    }
    root = multiply(root, 2);
  }
  return divisor;
}

/** The data in blocks, each with its correction, and the bytes of all blocks taken in turns. */
function addCorrection(data: readonly number[], version: number, level: QrLevel): number[] {
  const count = at(blocks[level], version);
  const length = at(correction[level], version);
  const divisor = divisorOf(length);
  const short = Math.floor(data.length / count);
  const longer = data.length % count; // So many blocks, the last ones, have a byte more.

  const parts: number[][] = [];
  const checks: number[][] = [];
  for (let i = 0, from = 0; i < count; i++) {
    const part = data.slice(from, from + short + (i < count - longer ? 0 : 1));
    from += part.length;
    const rest = divisor.map(() => 0);
    for (const byte of part) {
      const factor = byte ^ (rest.shift() as number);
      rest.push(0);
      for (let j = 0; j < length; j++) {
        rest[j] = (rest[j] as number) ^ multiply(divisor[j] as number, factor);
      }
    }
    parts.push(part);
    checks.push(rest);
  }
  const inTurns = (lists: number[][], longest: number) =>
    Array.from({ length: longest }, (_, i) => lists.flatMap((list) => list[i] ?? [])).flat();
  return [...inTurns(parts, short + 1), ...inTurns(checks, length)];
}

// ---- The squares.

/** What turns a data square over, for each mask. */
const masks: readonly ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** A value followed by what is left when it is divided: how a code protects its version and its level. */
function withRest(value: number, divisor: number, length: number): number {
  let rest = value;
  for (let i = 0; i < length; i++) rest = (rest << 1) ^ ((rest >>> (length - 1)) * divisor);
  return (value << length) | rest;
}

/** How hard a code is to read, by the standard's four rules. */
function penalty(squares: Uint8Array, size: number): number {
  let sum = 0;
  let dark = 0;
  for (let i = 0; i < size; i++) {
    for (const [along, across] of [
      [1, size],
      [size, 1],
    ] as const) {
      let run = 0;
      let last = -1;
      let seen = 0;
      // The four beyond the end are of the empty edge, where a corner mark's look-alike can lie too.
      for (let j = 0; j < size + 4; j++) {
        const square = j < size ? (squares[i * across + j * along] as number) : 0;
        seen = ((seen << 1) | square) & 0x7ff;
        // 1011101 with four light squares before or after it looks like a corner mark.
        if (seen === 0b00001011101 || seen === 0b10111010000) sum += 40;
        if (j >= size) continue;
        run = square === last ? run + 1 : 1;
        last = square;
        if (run === 5) sum += 3;
        else if (run > 5) sum++;
      }
    }
    for (let j = 0; j < size; j++) {
      const place = i * size + j;
      const square = squares[place] as number;
      dark += square;
      if (
        i > 0 &&
        j > 0 &&
        square === squares[place - 1] &&
        square === squares[place - size] &&
        square === squares[place - size - 1]
      ) {
        sum += 3;
      }
    }
  }
  const all = size * size;
  return sum + Math.floor((Math.abs(dark * 2 - all) * 10) / all) * 10;
}

function draw(bytes: readonly number[], version: number, level: QrLevel): Uint8Array {
  const size = version * 4 + 17;
  const squares = new Uint8Array(size * size);
  const taken = new Uint8Array(size * size); // By what isn't data.
  const set = (x: number, y: number, dark: boolean | number) => {
    squares[y * size + x] = dark ? 1 : 0;
    taken[y * size + x] = 1;
  };
  const rings = (x: number, y: number, radius: number, light: readonly number[]) => {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (x + dx < 0 || x + dx >= size || y + dy < 0 || y + dy >= size) continue;
        set(x + dx, y + dy, !light.includes(Math.max(Math.abs(dx), Math.abs(dy))));
      }
    }
  };

  // The dotted lines that show the reader the grid.
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  // The three corner marks, each with a light edge.
  for (const [x, y] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ] as const) {
    rings(x, y, 4, [2, 4]);
  }
  // The small marks, in lines that are evenly spaced from the end.
  const marks = version === 1 ? 0 : Math.floor(version / 7) + 2;
  const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (marks * 2 - 2)) * 2;
  const places = Array.from({ length: marks }, (_, i) =>
    i === 0 ? 6 : size - 7 - (marks - 1 - i) * step,
  );
  for (const x of places) {
    for (const y of places) {
      const inCorner =
        (x === 6 && y === 6) || (x === 6 && y === size - 7) || (y === 6 && x === size - 7);
      if (!inCorner) rings(x, y, 2, [1]);
    }
  }
  if (version > 6) {
    const bits = withRest(version, 0x1f25, 12);
    for (let i = 0; i < 18; i++) {
      const [long, short] = [size - 11 + (i % 3), Math.floor(i / 3)];
      set(long, short, (bits >>> i) & 1);
      set(short, long, (bits >>> i) & 1);
    }
  }
  /** Says twice which level and which mask the code has. */
  const setFormat = (mask: number) => {
    const levelMark = { L: 1, M: 0, Q: 3, H: 2 }[level];
    const bits = withRest((levelMark << 3) | mask, 0x537, 10) ^ 0x5412;
    for (let i = 0; i < 15; i++) {
      const bit = (bits >>> i) & 1;
      if (i < 8) {
        set(8, i < 6 ? i : i + 1, bit);
        set(size - 1 - i, 8, bit);
      } else {
        set(i === 8 ? 7 : 14 - i, 8, bit);
        set(8, size - 15 + i, bit);
      }
    }
    set(8, size - 8, true);
  };
  setFormat(0);

  // The data, in columns of two from the right, up and down in turns. It leaves out the dotted line.
  let next = 0;
  let up = true;
  for (let right = size - 1; right > 0; right -= right === 8 ? 3 : 2) {
    for (let i = 0; i < size; i++) {
      const y = up ? size - 1 - i : i;
      for (const x of [right, right - 1]) {
        if (taken[y * size + x]) continue;
        // Up to seven squares at the end stay light: they make no whole byte.
        squares[y * size + x] = ((bytes[next >>> 3] ?? 0) >>> (7 - (next & 7))) & 1;
        next++;
      }
    }
    up = !up;
  }

  const turnOver = (mask: number) => {
    const isTurned = masks[mask] as (typeof masks)[number];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const place = y * size + x;
        if (!taken[place] && isTurned(x, y)) squares[place] = (squares[place] as number) ^ 1;
      }
    }
    setFormat(mask);
  };
  let best = 0;
  let least = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    turnOver(mask);
    const sum = penalty(squares, size);
    if (sum < least) {
      least = sum;
      best = mask;
    }
    turnOver(mask); // Twice is as before.
  }
  turnOver(best);
  return squares;
}

/** The first version from `smallest` that holds the text, if there is one. */
function fit(characters: readonly string[], smallest: number, level: QrLevel) {
  if (characters.length === 0) return;
  let bits: Bits = [];
  for (let version = smallest; version <= 40; version++) {
    // The lengths of the pieces take more bits from these versions on, so the best cut may differ.
    if (version === smallest || version === 10 || version === 27) {
      bits = writeText(characters, version < 10 ? 0 : version < 27 ? 1 : 2);
    }
    if (bits.length <= dataBytes(version, level) * 8) return { bits, version };
  }
}

/** Names the limit for the kind of text it is. A mixed one that is too long has too many bytes in any case. */
function tooLong(text: string, bytes: number, level: QrLevel): string {
  const room = dataBytes(40, level) * 8 - 4;
  const most = /^\d+$/.test(text)
    ? `${Math.floor(((room - 14) * 3) / 10)} digits`
    : /^[\dA-Z $%*+\-./:]+$/.test(text)
      ? `${Math.floor(((room - 13) * 2) / 11)} capitals and digits`
      : `${Math.floor((room - 16) / 8)} bytes`;
  return `This text is too long for a QR code. It has ${bytes} bytes, and level ${level} holds at most ${most}.`;
}

/** Runs of dark squares, joined along each line. */
function pathOf(squares: Uint8Array, size: number): string {
  let path = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const from = x;
      while (x < size && squares[y * size + x]) x++;
      if (x > from) path += `M${from} ${y}h${x - from}v1h${from - x}z`;
    }
  }
  return path;
}

/**
 * The squares of a QR code for a text, in the smallest size that holds it. The same text gives the
 * same code everywhere, on a server too. Throws a RangeError when the text is empty, or longer than
 * the largest code holds.
 */
export function encodeQr(
  text: string,
  { level: least = "M", minVersion = 1, boost = true }: EncodeQrOptions = {},
): QrMatrix {
  if (text === "") throw new RangeError("A QR code needs a text, and this one is empty.");
  const bytes = new TextEncoder().encode(text).length;
  // More than 7,089 of anything never fits. Asked first, so that a huge text isn't worked through.
  const characters = bytes > 7089 ? [] : [...text];

  const smallest = Math.min(40, Math.max(1, Math.trunc(minVersion) || 1));
  const fitting = fit(characters, smallest, least);
  if (!fitting) throw new RangeError(tooLong(text, bytes, least));

  const { bits, version } = fitting;
  let level = least;
  if (boost) {
    for (const higher of levels.slice(levels.indexOf(least))) {
      if (bits.length <= dataBytes(version, higher) * 8) level = higher;
    }
  }
  const data = fill(bits, dataBytes(version, level));
  const squares = draw(addCorrection(data, version, level), version, level);
  const size = version * 4 + 17;
  return {
    size,
    version,
    level,
    get: (x, y) => x >= 0 && x < size && squares[y * size + x] === 1,
    path: pathOf(squares, size),
  };
}
