import { describe, expect, it } from "vitest";
import * as module from "./icon-parts.js";
import { drawOn, type IconMotion, type IconPart, nudge, pop, swing, turn } from "./icon-parts.js";

/** The last of the keyframes at each time, which is the one that counts. */
const at = ({ keyframes }: IconMotion, time: number) =>
  keyframes.filter(({ offset }) => offset === time).at(-1);

/** A keyframe without its time and easing, and a whole turn as none. */
const pose = ({ offset, easing, ...rest }: Keyframe = {}) =>
  rest.rotate === "360deg" ? { rotate: "0deg" } : rest;

const helpers: [string, IconMotion, Keyframe][] = [
  ["drawOn", drawOn(300, 100), { opacity: 1, strokeDasharray: "none", strokeDashoffset: "0px" }],
  ["nudge", nudge(3, -2, 400), { translate: "0px 0px" }],
  ["turn", turn(30, 400, [12, 12]), { rotate: "0deg" }],
  ["a whole turn", turn(360, 700, [12, 12]), { rotate: "0deg" }],
  ["pop", pop(1.2, 300, [12, 12]), { scale: "1" }],
  ["swing", swing(20, 700, [12, 3]), { rotate: "0deg" }],
];

describe("icon parts", () => {
  it.each(helpers)("%s starts and ends at the rest pose", (_, motion, rest) => {
    expect(pose(motion.keyframes[0])).toEqual(rest);
    expect(pose(motion.keyframes.at(-1))).toEqual(rest);
  });

  it.each(helpers)("%s has its times in order, from 0 to 1", (_, { keyframes }) => {
    const times = keyframes.flatMap(({ offset }) => (typeof offset === "number" ? [offset] : []));
    expect(times).toEqual([...times].sort((a, b) => a - b));
    for (const time of times) expect(time >= 0 && time <= 1).toBe(true);
  });

  it("drawOn hides the line for its delay and then draws it", () => {
    const motion = drawOn(300, 100);
    expect(motion.duration).toBe(400);
    expect(at(motion, 0)).toMatchObject({ opacity: 0 });
    const waiting = motion.keyframes.filter(({ offset }) => offset === 0.25);
    expect(waiting.map(({ opacity }) => opacity)).toEqual([0, 1]);
    expect(waiting[1]).toMatchObject({ strokeDashoffset: "101px", easing: "ease-in-out" });
  });

  it("drawOn without a delay or without any time has no broken offset", () => {
    expect(at(drawOn(300), 0)).toMatchObject({ opacity: 1, strokeDashoffset: "101px" });
    expect(drawOn(0).keyframes.every(({ offset }) => Number.isFinite(offset))).toBe(true);
  });

  it("nudge goes as far as it is told", () => {
    expect(nudge(3, -2, 400).keyframes[1]).toMatchObject({ translate: "3px -2px" });
  });

  it("turn goes round for a whole turn, and out and back for any other", () => {
    expect(turn(360, 700, [12, 12]).keyframes.map(({ rotate }) => rotate)).toEqual([
      "0deg",
      "360deg",
    ]);
    expect(turn(45, 400, [12, 12]).keyframes.map(({ rotate }) => rotate)).toEqual([
      "0deg",
      "45deg",
      "0deg",
    ]);
  });

  it("swing fades, to one side and the other", () => {
    const angles = swing(20, 700, [12, 3]).keyframes.map(({ rotate }) =>
      Number.parseFloat(String(rotate)),
    );
    expect(angles).toEqual([0, 20, -14, 8, -4, 0]);
  });

  it("turn, pop and swing carry their origin in units of the grid", () => {
    expect(turn(30, 400, [12, 4]).origin).toEqual([12, 4]);
    expect(pop(1.2, 300, [6, 18]).origin).toEqual([6, 18]);
    expect(swing(20, 700, [12, 3]).origin).toEqual([12, 3]);
  });

  it("holds functions and nothing that runs or is shared", () => {
    for (const value of Object.values(module)) expect(value).toBeTypeOf("function");
    expect(nudge(1, 1, 100).keyframes).not.toBe(nudge(1, 1, 100).keyframes);
  });

  it("a bell is plain data", () => {
    const bell: IconPart[] = [
      { shape: "path", attrs: { d: "M6 9a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" }, fill: true },
      { shape: "path", attrs: { d: "M10.5 21h3" }, motion: nudge(2, 0, 400) },
    ];
    expect(JSON.parse(JSON.stringify(bell))).toEqual(bell);
  });
});
