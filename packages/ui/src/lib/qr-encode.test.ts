import { describe, expect, it } from "vitest";
import { encodeQr, type QrLevel, type QrMatrix } from "./qr-encode.js";

const levels = ["L", "M", "Q", "H"] as const;

/*
 * A reader, written from the standard's side and with tables of its own: a mistake in the encoder's
 * tables shows here. It takes a code with no damage and throws when a byte is wrong.
 */

// "blocks.correction bytes in a block" for versions 1 to 40, from the standard's table of blocks.
const structure = {
  L: "1.7 1.10 1.15 1.20 1.26 2.18 2.20 2.24 2.30 4.18 4.20 4.24 4.26 4.30 6.22 6.24 6.28 6.30 7.28 8.28 8.28 9.28 9.30 10.30 12.26 12.28 12.30 13.30 14.30 15.30 16.30 17.30 18.30 19.30 19.30 20.30 21.30 22.30 24.30 25.30",
  M: "1.10 1.16 1.26 2.18 2.24 4.16 4.18 4.22 5.22 5.26 5.30 8.22 9.22 9.24 10.24 10.28 11.28 13.26 14.26 16.26 17.26 17.28 18.28 20.28 21.28 23.28 25.28 26.28 28.28 29.28 31.28 33.28 35.28 37.28 38.28 40.28 43.28 45.28 47.28 49.28",
  Q: "1.13 1.22 2.18 2.26 4.18 4.24 6.18 6.22 8.20 8.24 8.28 10.26 12.24 16.20 12.30 17.24 16.28 18.28 21.26 20.30 23.28 23.30 25.30 27.30 29.30 34.28 34.30 35.30 38.30 40.30 43.30 45.30 48.30 51.30 53.30 56.30 59.30 62.30 65.30 68.30",
  H: "1.17 1.28 2.22 4.16 4.22 4.28 5.26 6.26 8.24 8.28 11.24 11.28 16.22 16.24 18.24 16.30 19.28 21.28 25.26 25.28 25.30 34.24 30.30 32.30 35.30 37.30 40.30 42.30 45.30 48.30 51.30 54.30 57.30 60.30 63.30 66.30 70.30 74.30 77.30 81.30",
};
// Where the small marks stand, for versions 2 to 40.
const marks =
  "6 18|6 22|6 26|6 30|6 34|6 22 38|6 24 42|6 26 46|6 28 50|6 30 54|6 32 58|6 34 62|6 26 46 66|6 26 48 70|6 26 50 74|6 30 54 78|6 30 56 82|6 30 58 86|6 34 62 90|6 28 50 72 94|6 26 50 74 98|6 30 54 78 102|6 28 54 80 106|6 32 58 84 110|6 30 58 86 114|6 34 62 90 118|6 26 50 74 98 122|6 30 54 78 102 126|6 26 52 78 104 130|6 30 56 82 108 134|6 34 60 86 112 138|6 30 58 86 114 142|6 34 62 90 118 146|6 30 54 78 102 126 150|6 24 50 76 102 128 154|6 28 54 80 106 132 158|6 32 58 84 110 136 162|6 26 54 82 110 138 166|6 30 58 86 114 142 170";

const isTurned = [
  (row: number, column: number) => (row + column) % 2 === 0,
  (row: number) => row % 2 === 0,
  (_: number, column: number) => column % 3 === 0,
  (row: number, column: number) => (row + column) % 3 === 0,
  (row: number, column: number) => (Math.floor(row / 2) + Math.floor(column / 3)) % 2 === 0,
  (row: number, column: number) => ((row * column) % 2) + ((row * column) % 3) === 0,
  (row: number, column: number) => (((row * column) % 2) + ((row * column) % 3)) % 2 === 0,
  (row: number, column: number) => (((row + column) % 2) + ((row * column) % 3)) % 2 === 0,
];

type Grid = readonly (readonly number[])[];

const gridOf = ({ size, get }: QrMatrix): Grid =>
  Array.from({ length: size }, (_, y) => Array.from({ length: size }, (_, x) => Number(get(x, y))));

const powers = [1];
for (let i = 1; i < 255; i++) {
  const twice = (powers[i - 1] as number) * 2;
  powers.push(twice > 255 ? twice ^ 0x11d : twice);
}
const logarithms: number[] = [];
for (const [i, power] of powers.entries()) logarithms[power] = i;
const times = (a: number, b: number) =>
  a && b ? (powers[((logarithms[a] as number) + (logarithms[b] as number)) % 255] as number) : 0;

const placesOf = new Map<number, [number, number][]>();

/** Which squares hold data, in the order in which it is written. */
function dataPlaces(size: number): [number, number][] {
  const known = placesOf.get(size);
  if (known) return known;
  const version = (size - 17) / 4;
  const lines =
    version === 1 ? [] : (marks.split("|")[version - 2] as string).split(" ").map(Number);
  const last = lines.at(-1);
  // Three corners have the large marks.
  const small = lines.flatMap((cx) =>
    lines
      .filter((cy) => !(cx === 6 && (cy === 6 || cy === last)) && !(cy === 6 && cx === last))
      .map((cy) => [cx, cy] as const),
  );
  const nearMark = (x: number, y: number) =>
    small.some(([cx, cy]) => Math.abs(x - cx) <= 2 && Math.abs(y - cy) <= 2);
  const isFixed = (x: number, y: number) =>
    x === 6 ||
    y === 6 ||
    (x < 9 && y < 9) ||
    (x < 9 && y >= size - 8) ||
    (x >= size - 8 && y < 9) ||
    (version > 6 && ((x < 6 && y >= size - 11) || (y < 6 && x >= size - 11))) ||
    nearMark(x, y);

  const places: [number, number][] = [];
  const pairs: number[] = [];
  for (let x = size - 1; x > 6; x -= 2) pairs.push(x);
  pairs.push(5, 3, 1);
  pairs.forEach((right, i) => {
    for (let step = 0; step < size; step++) {
      const y = i % 2 === 0 ? size - 1 - step : step;
      for (const x of [right, right - 1]) if (!isFixed(x, y)) places.push([x, y]);
    }
  });
  placesOf.set(size, places);
  return places;
}

/** The data squares as they were before the mask. */
function read(grid: Grid) {
  const size = grid.length;
  const line = Array.from({ length: 15 }, (_, i) => {
    // From the end of the row to the left, then up the column: the first bit is the last read.
    const y = i < 6 ? i : i < 8 ? i + 1 : 8;
    const x = i < 8 ? 8 : i === 8 ? 7 : 14 - i;
    return grid[y]?.[x] as number;
  });
  const format = line.reduceRight((sum, bit) => sum * 2 + bit, 0) ^ 0x5412;
  const level = (["M", "L", "H", "Q"] as const)[format >> 13] as QrLevel;
  const mask = (format >> 10) & 7;
  const turned = isTurned[mask] as (row: number, column: number) => boolean;
  const bits = dataPlaces(size).map(([x, y]) => (grid[y]?.[x] as number) ^ Number(turned(y, x)));
  return { level, mask, bits };
}

const number = (bits: readonly number[]) => bits.reduce((sum, bit) => sum * 2 + bit, 0);

function decode(matrix: QrMatrix) {
  const grid = gridOf(matrix);
  const version = (grid.length - 17) / 4;
  const { level, mask, bits } = read(grid);
  const bytes = Array.from({ length: bits.length >> 3 }, (_, i) =>
    number(bits.slice(i * 8, i * 8 + 8)),
  );
  const [count, checks] = (structure[level].split(" ")[version - 1] as string)
    .split(".")
    .map(Number) as [number, number];
  const room = bytes.length - count * checks;
  const short = Math.floor(room / count);
  const blocks: number[][] = Array.from({ length: count }, () => []);
  bytes.forEach((byte, i) => {
    // The bytes that only the longer blocks have come after the last full turn.
    const extra = room - short * count;
    const block =
      i < short * count
        ? i % count
        : i < room
          ? count - extra + (i - short * count)
          : (i - room) % count;
    blocks[block]?.push(byte);
  });
  for (const block of blocks) {
    for (let i = 0; i < checks; i++) {
      const rest = block.reduce((sum, byte) => times(sum, powers[i] as number) ^ byte, 0);
      if (rest !== 0) throw new Error(`version ${version}, level ${level}: a block doesn't add up`);
    }
  }
  const data = blocks.flatMap((block) => block.slice(0, -checks));

  const stream = data.flatMap((byte) => [...byte.toString(2).padStart(8, "0")].map(Number));
  let at = 0;
  const take = (length: number) => {
    at += length;
    return number(stream.slice(at - length, at));
  };
  const signs = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
  const range = version < 10 ? 0 : version < 27 ? 1 : 2;
  const out: number[] = [];
  const say = (text: string) => out.push(...new TextEncoder().encode(text));
  while (stream.length - at >= 4) {
    const mode = take(4);
    if (mode === 0) break;
    if (mode === 1) {
      for (let left = take([10, 12, 14][range] as number); left > 0; left -= 3) {
        const digits = Math.min(3, left);
        say(String(take([0, 4, 7, 10][digits] as number)).padStart(digits, "0"));
      }
    } else if (mode === 2) {
      for (let left = take([9, 11, 13][range] as number); left > 0; left -= 2) {
        const pair = take(left > 1 ? 11 : 6);
        say(left > 1 ? `${signs[Math.floor(pair / 45)]}${signs[pair % 45]}` : `${signs[pair]}`);
      }
    } else if (mode === 4) {
      for (let left = take(range ? 16 : 8); left > 0; left--) out.push(take(8));
    } else throw new Error(`mode ${mode}`);
  }
  const text = new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(out));
  return { text, version, level, mask, bytes };
}

/** What the mask costs, by the standard's four rules, counted in the lines as text. */
function penaltyOf(grid: Grid): number {
  const size = grid.length;
  const rows = grid.map((row) => row.join(""));
  const columns = grid.map((_, x) => grid.map((row) => row[x]).join(""));
  let sum = 0;
  for (const line of [...rows, ...columns]) {
    for (const [run] of line.matchAll(/0{5,}|1{5,}/g)) sum += run.length - 2;
    sum += 40 * [...`0000${line}0000`.matchAll(/(?=10111010000|00001011101)/g)].length;
  }
  for (let y = 1; y < size; y++) {
    for (let x = 1; x < size; x++) {
      const four = [grid[y]?.[x], grid[y - 1]?.[x], grid[y]?.[x - 1], grid[y - 1]?.[x - 1]];
      if (new Set(four).size === 1) sum += 3;
    }
  }
  const share = grid.flat().filter(Boolean).length / size ** 2;
  return sum + 10 * Math.floor(Math.abs(share - 0.5) * 20);
}

// Seeded, so that a failure can be repeated.
function randomText(seed: number, length: number, signs: string): string {
  const all = [...signs];
  let state = seed + 1;
  return Array.from({ length }, () => {
    state = (state * 48_271) % 2_147_483_647;
    return all[state % all.length];
  }).join("");
}

describe("encodeQr", () => {
  it("gives the bytes of the standard's own example", () => {
    const { bytes } = decode(encodeQr("01234567", { boost: false }));
    const data = "10 20 0c 56 61 80 ec 11 ec 11 ec 11 ec 11 ec 11";
    const correction = "a5 24 d4 c1 ed 36 c7 87 2c 55";
    expect(bytes.map((byte) => byte.toString(16).padStart(2, "0")).join(" ")).toBe(
      `${data} ${correction}`,
    );
  });

  // Drawn by another encoder, a hexadecimal number for each row.
  it.each([
    [
      "HELLO WORLD",
      "L",
      "1fc57f 104141 17545d 17415d 174b5d 104e41 1fd57f 1400 1df5c4 1d9611 1d6e58 132bae 3ee75 1445 1fd12c 105468 17597f 1746a2 1756e9 10538b 1fd6e1",
    ],
    [
      "HELLO WORLD",
      "M",
      "1fc57f 105c41 17455d 17455d 17575d 104e41 1fd57f 0 154912 f1211 3fa58 1eb3ae 9ea75 1445 1fc12c 104c68 17597f 1746a2 175ee9 10438b 1fdae1",
    ],
    [
      "HELLO WORLD",
      "Q",
      "1fc27f 104841 17495d 175a5d 174e5d 105e41 1fd57f 1a00 c4b68 2b4bb c46f2 70c04 1bfddf 10ef 1fce86 1041c2 174ed5 174008 175843 105d21 1fc84b",
    ],
    [
      "HELLO WORLD",
      "H",
      "1fddb7f 1045b41 175415d 174cf5d 175965d 1048241 1fd557f 15900 c7a55 1b3c569 142250 172a2f2 15ce0f5 1d908ca 1161784 130b535 1548bfd 1951e 1fc6f56 1052f1f 1740dfb 17470ad 174a549 1041e4c 1fc7357",
    ],
    [
      "https://example.com/menu?table=12",
      "M",
      "1fc54e7f 10538741 1741245d 174e965d 1755925d 104b7f41 1fd5557f 92f00 154e1f12 1981b549 1b6f7877 485dd92 e5c7bcb 6226cc9 1dd090bb 5930baa 8610bcb 30389cd 137444d3 c3bed3a 11794bf0 144b17 1fcf8f5b 104c3918 175729f1 174e0197 17594139 104dbb42 1fdadb33",
    ],
  ] as const)("draws %s at level %s as another encoder does", (text, level, hex) => {
    const size = hex.split(" ").length;
    const theirs = hex
      .split(" ")
      .map((row) => [...Number.parseInt(row, 16).toString(2).padStart(size, "0")].map(Number));
    const ours = gridOf(encodeQr(text, { level, boost: false }));
    // Encoders read the rules on masks in slightly different ways, and any mask is right: so the
    // data is compared without it, and everything around the data as it is.
    expect(read(ours).bits).toEqual(read(theirs).bits);
    const isData = new Set(dataPlaces(size).map(([x, y]) => `${x} ${y}`));
    const around = (grid: Grid) =>
      grid.map((row, y) =>
        row.map((square, x) => {
          const isFormat =
            (x === 8 && (y < 9 || y > size - 8)) || (y === 8 && (x < 9 || x > size - 9));
          return isData.has(`${x} ${y}`) || isFormat ? "." : square;
        }),
      );
    expect(around(ours)).toEqual(around(theirs));
  });

  it("can be read in every version at every level", () => {
    for (let version = 1; version <= 40; version++) {
      for (const level of levels) {
        const code = encodeQr("Zoë 5", { level, minVersion: version, boost: false });
        expect(code.size).toBe(17 + 4 * version);
        expect(decode(code)).toMatchObject({ text: "Zoë 5", version, level });
      }
    }
  }, 60_000);

  it("can be read for texts of any length and any signs", () => {
    const kinds = [
      "0123456789",
      "0123456789ABCXYZ $%*+-./:",
      "0123456789ABCDEFGHIJKLMNOPabcdefghijklmnop",
      "00000000000000011111111111111AAAAAAAAAAAAAAAAaé",
      "aé✨سوق日本👩",
    ];
    for (let i = 0; i < 40; i++) {
      const length = 1 + Math.floor((i / 39) ** 2 * (i % 5 === 4 ? 700 : 2000));
      const text = randomText(i, length, kinds[i % 5] as string);
      const code = encodeQr(text, { level: levels[i % 2] });
      expect(decode(code)).toMatchObject({ text, version: code.version, level: code.level });
    }
  }, 60_000);

  it.each([
    ["emoji", "👩‍👩‍👧 family 🇳🇴"],
    ["Arabic", "سوق الكتب ٢٠٢٦"],
    ["Japanese", "日本語のメニュー"],
  ])("keeps %s", (_, text) => {
    expect(decode(encodeQr(text)).text).toBe(text);
  });

  it("writes half a surrogate pair as the sign for what can't be read", () => {
    expect(decode(encodeQr("a\ud83d")).text).toBe("a\ufffd");
  });

  it("writes digits and capitals in fewer bits, also inside another text", () => {
    // As bytes alone these 57 would need version 4.
    const text = `https://example.com/t/${"1234567890".repeat(3)}12345`;
    expect(text).toHaveLength(57);
    expect(encodeQr(text).version).toBe(3);
    expect(decode(encodeQr(text)).text).toBe(text);
  });

  it("takes the mask that is easiest to read", () => {
    for (const text of ["01234567", "Glowyx UI", "https://example.com/menu?table=12"]) {
      const code = encodeQr(text);
      const grid = gridOf(code);
      const { mask } = decode(code);
      const data = dataPlaces(code.size);
      const turned = (row: number, column: number, by: number) =>
        Number((isTurned[by] as (row: number, column: number) => boolean)(row, column));
      const sums = isTurned.map((_, other) => {
        const copy = grid.map((row) => [...row]);
        for (const [x, y] of data) {
          (copy[y] as number[])[x] =
            (grid[y]?.[x] as number) ^ turned(y, x, mask) ^ turned(y, x, other);
        }
        // The bits that name the mask count as well. They follow from a code that has it.
        for (const [x, y, bit] of formatOf(code.level, other, code.size)) {
          (copy[y] as number[])[x] = bit;
        }
        return penaltyOf(copy);
      });
      expect(sums[mask]).toBe(Math.min(...sums));
    }
  });

  it.each([
    ["L", "7", 7089, "7089 digits"],
    ["M", "7", 5596, "5596 digits"],
    ["Q", "7", 3993, "3993 digits"],
    ["H", "7", 3057, "3057 digits"],
    ["L", "A", 4296, "4296 capitals and digits"],
    ["M", "A", 3391, "3391 capitals and digits"],
    ["Q", "A", 2420, "2420 capitals and digits"],
    ["H", "A", 1852, "1852 capitals and digits"],
    ["L", "a", 2953, "2953 bytes"],
    ["M", "a", 2331, "2331 bytes"],
    ["Q", "a", 1663, "1663 bytes"],
    ["H", "a", 1273, "1273 bytes"],
  ] as const)(
    "at level %s holds as many %j as the standard says: %i",
    (level, sign, most, said) => {
      expect(encodeQr(sign.repeat(most), { level })).toMatchObject({ version: 40, level });
      const tooLong = () => encodeQr(sign.repeat(most + 1), { level });
      expect(tooLong).toThrow(RangeError);
      expect(tooLong).toThrow(`level ${level} holds at most ${said}.`);
    },
  );

  it("refuses a huge text at once, and an empty one", () => {
    expect(() => encodeQr("é".repeat(1_000_000))).toThrow("It has 2000000 bytes");
    expect(() => encodeQr("")).toThrow(RangeError);
  });

  it("raises the level when that costs no space, and never the version", () => {
    expect(encodeQr("01234567", { level: "L" })).toMatchObject({ version: 1, level: "H" });
    expect(encodeQr("01234567", { level: "L", boost: false }).level).toBe("L");
    for (let length = 1; length < 200; length += 23) {
      for (const level of levels) {
        const text = randomText(length, length, "abc123");
        const plain = encodeQr(text, { level, boost: false });
        const boosted = encodeQr(text, { level });
        expect(boosted.version).toBe(plain.version);
        expect(levels.indexOf(boosted.level)).toBeGreaterThanOrEqual(levels.indexOf(level));
      }
    }
  });

  it("makes a code as large as it is told to, from 1 to 40", () => {
    expect(encodeQr("a", { minVersion: 5 }).version).toBe(5);
    expect(encodeQr("a".repeat(100), { minVersion: 2 }).version).toBeGreaterThan(2);
    expect(encodeQr("a", { minVersion: 0 }).version).toBe(1);
    expect(encodeQr("a", { minVersion: 99 }).version).toBe(40);
    expect(encodeQr("a", { minVersion: Number.NaN }).version).toBe(1);
  });

  it("gives a path that covers the dark squares and nothing else", () => {
    const code = encodeQr("https://example.com");
    const drawn = Array.from({ length: code.size }, () => new Array<number>(code.size).fill(0));
    for (const [, x, y, width] of code.path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\3z/g)) {
      for (let i = 0; i < Number(width); i++) (drawn[Number(y)] as number[])[Number(x) + i] = 1;
    }
    expect(drawn).toEqual(gridOf(code));
    expect(code.path.replace(/M\d+ \d+h(\d+)v1h-\1z/g, "")).toBe("");
  });

  it("has no dark squares outside", () => {
    const { get, size } = encodeQr("a");
    expect(get(0, 0)).toBe(true);
    expect([get(-1, 0), get(size, 0), get(0, -1), get(0, size)]).toEqual(Array(4).fill(false));
  });
});

/** The squares that name the level and the mask. The table is the standard's, each code as 15 bits. */
function formatOf(level: QrLevel, mask: number, size: number): [number, number, number][] {
  const codes = {
    L: [0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976],
    M: [0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0],
    Q: [0x355f, 0x3068, 0x3f31, 0x3a06, 0x24b4, 0x2183, 0x2eda, 0x2bed],
    H: [0x1689, 0x13be, 0x1ce7, 0x19d0, 0x0762, 0x0255, 0x0d0c, 0x083b],
  };
  const code = codes[level][mask] as number;
  return Array.from({ length: 15 }, (_, i): [number, number, number][] => {
    const bit = (code >> i) & 1;
    return [
      [i < 8 ? 8 : i === 8 ? 7 : 14 - i, i < 6 ? i : i < 8 ? i + 1 : 8, bit],
      i < 8 ? [size - 1 - i, 8, bit] : [8, size - 15 + i, bit],
    ];
  }).flat();
}
