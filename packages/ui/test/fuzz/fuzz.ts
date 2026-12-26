/**
 * Fuzz tests: rules that have to hold for every input, tried on inputs that nobody thought of.
 * CONTRIBUTING.md says how to run them, and how to repeat what one of them found.
 */
import { appendFileSync } from "node:fs";
import { createContext, Script } from "node:vm";
import * as fc from "fast-check";
import { it } from "vitest";

const { FUZZ_SEED, FUZZ_PATH, FUZZ_SECONDS, GITHUB_STEP_SUMMARY } = process.env;

/** With the usual tests it is always the same one, so that nobody's pull request fails by chance. */
const seed = FUZZ_SEED ? Number(FUZZ_SEED) | 0 : 20261226;
/** How long each rule is tried in a long round. Without it each is tried as often as it says. */
export const seconds = Number(FUZZ_SECONDS ?? 0);

export interface FuzzOptions {
  /** How many inputs the short round tries. Default 100. */
  runs?: number;
  /** How long one input may take, in milliseconds. Default 1,000. */
  limit?: number;
}

class TooSlow extends Error {}

/** The first line runs in a context of its own, because only there Node stops what doesn't end. */
const context = createContext({ job: undefined as (() => void) | undefined });
const script = new Script("job()");

/** Does `job`, and throws when it takes too long: also from within a pattern that never ends. */
function inTime(job: () => void, limit: number): void {
  context.job = job;
  try {
    script.runInContext(context, { timeout: limit });
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code !== "ERR_SCRIPT_EXECUTION_TIMEOUT") throw error;
    throw new TooSlow(`This takes longer than ${limit} ms.`);
  }
}

type Arbitraries<Values extends unknown[]> = { [K in keyof Values]: fc.Arbitrary<Values[K]> };

/** A test that `check` throws for none of the values that the arbitraries think of. */
export function holds<Values extends [unknown, ...unknown[]]>(
  name: string,
  arbitraries: Arbitraries<Values>,
  check: (...values: Values) => void,
  { runs = 100, limit = 1000 }: FuzzOptions = {},
): void {
  it(name, async () => {
    let last = performance.now();
    const property = fc.property<Values>(...arbitraries, async (...all) => {
      const values = all.slice(0, arbitraries.length) as Values;
      // Vitest hears nothing of a worker that never pauses, and gives it up.
      if (performance.now() - last > 200) {
        await new Promise((done) => setImmediate(done));
        last = performance.now();
      }
      try {
        inTime(() => check(...values), limit);
      } catch (error) {
        // A machine can stand still for a moment. What is slow by itself is slow again.
        if (!(error instanceof TooSlow)) throw error;
        inTime(() => check(...values), limit);
      }
    });
    let found: fc.RunDetails<Values> | undefined;
    const plugins: fc.Plugin<Values>[] = [
      () => ({
        onAllRunsComplete(details) {
          found = details;
        },
      }),
      // An input that hangs takes long to be made shorter. After a minute it is short enough.
      fc.interruptAfterTimeLimit((seconds || 60) * 1000),
    ];
    try {
      await fc.assert(property, {
        seed,
        ...(FUZZ_PATH && { path: FUZZ_PATH }),
        numRuns: seconds ? 1_000_000_000 : runs,
        plugins,
      });
    } catch (error) {
      if (!found?.failed || !(error instanceof Error)) throw error;
      const again = `FUZZ_SEED=${found.seed} FUZZ_PATH="${found.counterexamplePath}" npx vitest run --project fuzz -t "${name}"`;
      if (seconds && GITHUB_STEP_SUMMARY) {
        appendFileSync(
          GITHUB_STEP_SUMMARY,
          `### ${name}\n\n~~~~~~text\n${error.message}\n${error.cause ?? ""}\n\nAgain:\n${again}\n~~~~~~\n\n`,
        );
      }
      error.message += `\n\nAgain:\n${again}\n`;
      throw error;
    }
  });
}

/** Any text that can be sent: control characters, accents without a letter, letters of every script. */
export const wholeText = (maxLength = 40): fc.Arbitrary<string> =>
  fc.string({ unit: "binary", maxLength });

/** Any text at all. A stream or a limit may also cut an emoji in two, which leaves half a character. */
export const anyText = (maxLength = 40): fc.Arbitrary<string> =>
  fc.string({
    unit: fc.oneof(
      { weight: 20, arbitrary: fc.string({ unit: "binary", minLength: 1, maxLength: 1 }) },
      { weight: 1, arbitrary: fc.constantFrom("\ud83d", "\ude00") },
    ),
    maxLength,
  });

/** A text of a format: made of its own signs and words, with anything else in between. */
export const textOf = (pieces: readonly string[], maxLength = 24): fc.Arbitrary<string> =>
  fc.string({
    unit: fc.oneof(
      { weight: 12, arbitrary: fc.constantFrom(...pieces) },
      { weight: 1, arbitrary: anyText(1) },
    ),
    maxLength,
  });

/** How long a long text is. What takes the square of this in steps is a page that hangs. */
const LONG = 100_000;

/** Says what it repeats when it is shown, and not all of itself. */
function longText(begin: string, unit: string, end: string) {
  const count = Math.ceil(LONG / unit.length);
  const [first, repeated, last] = [begin, unit, end].map((part) => JSON.stringify(part));
  return {
    text: begin + unit.repeat(count) + end,
    [fc.toStringMethod]: () => `${first} + ${repeated}.repeat(${count}) + ${last}`,
  };
}

/**
 * A few signs of a format that go on and on. Patterns and loops that go back over what they have read
 * take seconds for these.
 */
export const longTextOf = (pieces: readonly string[]): fc.Arbitrary<{ text: string }> =>
  fc
    .tuple(
      textOf(pieces, 3),
      // Mostly it is one sign or word that goes on for too long, such as a row of spaces.
      fc.oneof(
        fc.constantFrom(...pieces),
        fc.string({ unit: fc.constantFrom(...pieces), minLength: 1, maxLength: 5 }),
      ),
      textOf(pieces, 3),
    )
    .filter(([, unit]) => unit !== "")
    .map(([begin, unit, end]) => longText(begin, unit, end));

/** Two tests of what reads a text from outside: it never throws, and never goes on for seconds. */
export function reads(
  name: string,
  pieces: readonly string[],
  read: (text: string) => unknown,
): void {
  holds(`${name} takes any text`, [textOf(pieces)], (text) => void read(text));
  holds(
    `${name} is done with a long text`,
    [longTextOf(pieces)],
    ({ text }) => {
      read(text);
    },
    // Each takes a while. The long round tries hundreds of them.
    { runs: 10, limit: 2000 },
  );
}
