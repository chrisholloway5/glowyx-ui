import { type Point, round, smoothSegments } from "./chart-utils.js";

/*
 * Where the points of a Journey Map's mood stand, and the piece of their line in each stage. One stage is 1 wide, so the
 * line is the same however wide the columns are.
 */

export interface JourneyMapMoodPoint {
  /** The id of its stage. */
  stage: string;
  /** From -2, very bad, to 2, very good. */
  value: number;
  /** Why. */
  note?: string | undefined;
}

export interface PlacedMood {
  value: number;
  /** Which of the five words is nearest, from 0. Halfway between two it is the stronger one, above and below alike. */
  word: number;
  note?: string | undefined;
  /** Its place along the way: 2.5 is the middle of the third stage. */
  at: number;
  /** In percent from the top. */
  y: number;
}

/** The points of each stage, spread evenly over it. One without a number, or for no stage, isn't there. */
export function placeMoods(
  stages: readonly string[],
  points: readonly JourneyMapMoodPoint[],
): PlacedMood[][] {
  return stages.map((id, place) => {
    const own = points.filter(({ stage, value }) => stage === id && Number.isFinite(value));
    return own.map(({ value: given, note }, i) => {
      const value = Math.max(-2, Math.min(2, given));
      const word = 2 + Math.sign(value) * Math.round(Math.abs(value));
      return { value, word, note, at: place + (i + 0.5) / own.length, y: 50 - value * 20 };
    });
  });
}

/**
 * The parts of the line that run through a stage, as SVG paths in a box of 100 by 100 that is as large as the stage. They
 * begin and end outside of it, where the points beside it are. A stage without a point breaks the line.
 */
export function moodSegments(moods: readonly (readonly PlacedMood[])[], stage: number): string[] {
  let run: Point[] = [];
  const runs = [run];
  for (const points of moods) {
    if (points.length === 0) {
      run = [];
      runs.push(run);
    }
    for (const { at, y } of points) run.push({ x: at, y });
  }
  const write = ({ x, y }: Point) => `${round((x - stage) * 100)} ${round(y)}`;
  return runs
    .flatMap(smoothSegments)
    .filter(({ from, to }) => to.x > stage && from.x < stage + 1)
    .map(({ from, c1, c2, to }) => `M${write(from)}C${write(c1)} ${write(c2)} ${write(to)}`);
}
