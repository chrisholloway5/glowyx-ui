import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { hash, noise2, seeded, seedOf, spread } from "./seeded-random.js";

const range = (length: number) => Array.from({ length }, (_, i) => i);

describe("the numbers", () => {
  // Pictures that people have on their pages are drawn from these: another number is another picture.
  it("stay the same over releases", () => {
    const next = seeded(7);
    expect({
      hash: [hash(0, 0), hash(1, 0), hash(0, 1), hash(999, 3), hash(-5, 2)],
      seeded: [next(), next(), next(), next()],
      spread: [spread(0), spread(1), spread(35), spread(0, 4)],
      seedOf: [seedOf(""), seedOf("Ada"), seedOf("ada")],
      noise2: [
        noise2(0.5, 0.5, 1),
        noise2(3.2, -1.7, 1),
        noise2(3.2, -1.7, 2),
        noise2(1e6, 0.3, 9),
      ],
    }).toMatchInlineSnapshot(`
      {
        "hash": [
          0.11688531329855323,
          0.32712146849371493,
          0.25758417742326856,
          0.027078297920525074,
          0.9978630666155368,
        ],
        "noise2": [
          -0.3232233047033632,
          -0.0466054754104063,
          0.5249379710070924,
          0.16144096342626307,
        ],
        "seedOf": [
          3449831740,
          2802194351,
          3256339582,
        ],
        "seeded": [
          0.011704753153026104,
          0.06195825757458806,
          0.97690763277933,
          0.6990287057124078,
        ],
        "spread": [
          [
            0.2780602421680942,
            0.13620537458409632,
          ],
          [
            0.015171662825069099,
            0.7070942609492332,
          ],
          [
            0.7347936404875846,
            0.04377533896882824,
          ],
          [
            0.8279055195720411,
            0.9946406757408108,
          ],
        ],
      }
    `);
  });
});

describe("hash", () => {
  it("is spread evenly from 0 to 1, for every salt", () => {
    for (const salt of [0, 1, 2, 77]) {
      const tenths = new Array(10).fill(0);
      for (const i of range(5000)) tenths[Math.floor(hash(i, salt) * 10)]++;
      expect(tenths).toHaveLength(10);
      expect(Math.min(...tenths)).toBeGreaterThan(400);
    }
  });
});

describe("seeded", () => {
  it("repeats itself for the same seed only", () => {
    const run = (seed: number) => {
      const next = seeded(seed);
      return range(20).map(() => next());
    };
    expect(run(3)).toEqual(run(3));
    expect(run(3)).not.toEqual(run(4));
    expect(run(3).every((n) => n >= 0 && n < 1)).toBe(true);
  });

  it("takes a seed from seedOf, and none that isn't a number", () => {
    expect(seeded(seedOf("Mill Lane"))()).toBeGreaterThanOrEqual(0);
    expect(seeded(Number.NaN)()).toBe(seeded(0)());
  });
});

describe("spread", () => {
  it("leaves no quarter of the box empty from 8 points on", () => {
    const poor = range(3000).filter((salt) => {
      const quarters = range(8).map((i) => {
        const [u, v] = spread(i, salt);
        return Math.floor(u * 2) + 2 * Math.floor(v * 2);
      });
      return new Set(quarters).size < 4;
    });
    expect(poor).toEqual([]);
  });

  it("keeps the points inside the box, and gives each salt its own", () => {
    for (const i of range(500)) {
      for (const place of spread(i, 9)) {
        expect(place).toBeGreaterThanOrEqual(0);
        expect(place).toBeLessThan(1);
      }
    }
    expect(spread(3, 1)).not.toEqual(spread(3, 2));
  });
});

describe("seedOf", () => {
  it("agrees for an accent typed as one sign or as two", () => {
    expect("Zo\u00eb").not.toBe("Zoe\u0308");
    expect(seedOf("Zo\u00eb")).toBe(seedOf("Zoe\u0308"));
  });

  it("gives every text a whole number, the empty one too", () => {
    for (const text of ["", "a", "東京", "\ud800", "x".repeat(10_000)]) {
      const seed = seedOf(text);
      expect(Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32, text.slice(0, 5)).toBe(true);
    }
  });

  it("tells names apart that differ by one letter", () => {
    expect(new Set(range(2000).map((i) => seedOf(`user-${i}`))).size).toBe(2000);
  });
});

describe("noise2", () => {
  it("stays between -1 and 1, and uses most of it", () => {
    const values = range(20_000).map((i) => noise2(i * 0.137, i * 0.0713, 5));
    expect(Math.max(...values)).toBeLessThanOrEqual(1);
    expect(Math.min(...values)).toBeGreaterThanOrEqual(-1);
    expect(Math.max(...values)).toBeGreaterThan(0.7);
    expect(Math.min(...values)).toBeLessThan(-0.7);
  });

  it("is smooth, also across whole numbers and below 0", () => {
    for (const i of range(4000)) {
      const x = i * 0.01 - 20;
      expect(Math.abs(noise2(x + 0.01, 0.4, 2) - noise2(x, 0.4, 2))).toBeLessThan(0.05);
    }
  });

  it("gives another land for another seed", () => {
    expect(noise2(0.4, 0.6, 1)).not.toBe(noise2(0.4, 0.6, 2));
  });
});

describe("the backgrounds", () => {
  const effects = join(import.meta.dirname, "../components/effects");
  /** What draws a still on the server: every effect that stands on the backgrounds' shared code. */
  const backgrounds = readdirSync(effects)
    .filter((file) => file.endsWith(".tsx") && !file.endsWith(".test.tsx"))
    .map((file) => ({ file, code: readFileSync(join(effects, file), "utf8") }))
    .filter(({ code }) => /\/(?:background-frame|use-background)\.js"/.test(code));

  it("draw nothing by chance or by the clock, which differ on the server", () => {
    const faults = backgrounds.filter(({ code }) => /\bMath\.random\(|\bDate\.now\(/.test(code));
    expect(faults.map(({ file }) => file)).toEqual([]);
  });
});
