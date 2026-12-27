import { describe, expect, it } from "vitest";
import { chapterToOpen, lessonShare, outlineSum, searchOutline } from "./course-outline-sums.js";

const lesson = (id: string, rest: object = {}) => ({ id, title: `Lesson ${id}`, ...rest });

describe("lessonShare", () => {
  it("takes what was watched", () => {
    expect(lessonShare(lesson("a"), {})).toBe(0);
    expect(lessonShare(lesson("a", { status: "started", progress: 0.4 }), {})).toBe(0.4);
    expect(lessonShare(lesson("a", { status: "done", progress: 0.4 }), {})).toBe(1);
  });

  it("lets the hand win", () => {
    expect(lessonShare(lesson("a", { status: "started", progress: 0.4 }), { a: true })).toBe(1);
    expect(lessonShare(lesson("a", { status: "done" }), { a: false })).toBe(0);
    expect(lessonShare(lesson("a", { status: "started", progress: 0.4 }), { a: false })).toBe(0.4);
  });

  it("is never done by a number alone", () => {
    expect(lessonShare(lesson("a", { status: "started", progress: 1 }), {})).toBe(0.99);
    expect(lessonShare(lesson("a", { status: "started", progress: -3 }), {})).toBe(0);
    expect(lessonShare(lesson("a", { status: "started", progress: Number.NaN }), {})).toBe(0);
  });
});

describe("outlineSum", () => {
  it("counts what is left", () => {
    const lessons = [
      lesson("a", { minutes: 10, status: "done" }),
      lesson("b", { minutes: 20, status: "started", progress: 0.25 }),
      lesson("c", { minutes: 5 }),
      lesson("d"),
    ];
    expect(outlineSum(lessons, {})).toEqual({
      lessons: 4,
      done: 1,
      isBegun: true,
      minutesLeft: 20,
    });
    expect(outlineSum(lessons, { b: true, a: false }).minutesLeft).toBe(15);
  });

  it("says nothing of minutes that nobody gave", () => {
    expect(outlineSum([lesson("a"), lesson("b", { minutes: -2 })], {})).toEqual({
      lessons: 2,
      done: 0,
      isBegun: false,
      minutesLeft: null,
    });
    expect(outlineSum([], {}).lessons).toBe(0);
  });
});

const chapters = [
  { id: "1", title: "Clay", lessons: [lesson("a", { status: "done" })] },
  {
    id: "2",
    title: "Glazing",
    lessons: [
      { id: "b", title: "Émail and ash" },
      { id: "c", title: "The kiln" },
    ],
  },
];

describe("searchOutline", () => {
  const ids = (query: string) =>
    searchOutline(chapters, query).map(
      ({ id, lessons }) => `${id}: ${lessons.map((one) => one.id).join(" ")}`,
    );

  it("keeps the lessons that have every word", () => {
    expect(ids("ash email")).toEqual(["2: b"]);
    expect(ids("ash kiln")).toEqual([]);
  });

  it("keeps a chapter whole that has them itself, and all without a query", () => {
    expect(ids("glaz")).toEqual(["2: b c"]);
    expect(ids("  ")).toEqual(["1: a", "2: b c"]);
  });
});

describe("chapterToOpen", () => {
  it("opens where one is, or goes on", () => {
    expect(chapterToOpen(chapters, "a", {})).toBe("1");
    expect(chapterToOpen(chapters, undefined, {})).toBe("2");
    expect(chapterToOpen(chapters, "gone", { b: true, c: true })).toBe("1");
    expect(chapterToOpen([], undefined, {})).toBeUndefined();
  });
});
