import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { drawing, drawingIds, iconsFolder, readDrawing } from "./drawing.ts";

const about = { id: "x", title: "X", category: "files", tags: ["one", "two", "three", "four"] };
const problemsOf = (...shapes: unknown[]) => drawing({ ...about, shapes }, "x").problems;
const disc = { role: "body", circle: [12, 12, 9.75] };

describe("a drawing's file", () => {
  it("passes when everything is there", () => {
    expect(problemsOf(disc)).toEqual([]);
  });

  it("says what is wrong with its words, and what to do", () => {
    const wrong = { id: "y", title: "x", category: "stuff", tags: ["One", "a"], colour: "red" };
    expect(drawing({ ...wrong, shapes: [disc] }, "x").problems).toEqual([
      expect.stringContaining('"colour" isn\'t a field'),
      '"id" must be the file\'s name, "x"',
      expect.stringContaining('"title" says what the icon shows'),
      expect.stringContaining('the category "stuff" doesn\'t exist: use accessibility, ai'),
      expect.stringContaining("2 tags: give four to ten"),
      'the tag "One" should be plain words in small letters',
    ]);
    expect(drawing({ ...about, id: "2d", shapes: [disc] }, "2d").problems).toEqual([
      expect.stringContaining("starts with a letter"),
    ]);
  });

  it("says which shape is wrong", () => {
    const wrong: [unknown, string][] = [
      [{ circle: [12, 12, 9] }, "shape 1: needs a role"],
      [{ role: "mass", circle: [12, 12, 9] }, 'the role "mass" doesn\'t exist'],
      [{ role: "body" }, "needs exactly one of circle"],
      [{ role: "body", circle: [12, 12, 9], line: [0, 0, 1, 1] }, "needs exactly one of circle"],
      [{ role: "body", circle: [12, 12] }, "circle needs 3 numbers"],
      [{ role: "body", circle: [12, 12, 9.3] }, "9.3 is off the grid"],
      [{ role: "body", path: "M2 2h8v8" }, "a body is a closed shape"],
      [{ role: "line", path: "M2 2k8" }, "the path can't be read"],
      [
        {
          role: "line",
          points: [
            [2, 2],
            [4, 2],
            [4, 4],
          ],
          r: 3,
        },
        "need more room",
      ],
      [{ role: "line", line: [2, 2, 4, 4], fill: "red" }, '"fill" means nothing'],
      [{ part: "nothing" }, 'there is no part "nothing"'],
      [{ role: "line", line: [2, 2, 4, 4], move: [0.1, 0] }, '"move" is [dx, dy]'],
    ];
    for (const [shape, problem] of wrong) {
      expect(problemsOf(shape).join("\n"), problem).toContain(problem);
    }
  });

  it("accepts a path whose arcs have any angle", () => {
    expect(problemsOf({ role: "line", path: "M2 2a4 6 33.3 0 1 6 6" })).toEqual([]);
  });
});

describe("parts", () => {
  let folder = "";
  const write = (name: string, value: unknown) =>
    writeFileSync(join(folder, `${name}.json`), JSON.stringify(value));
  beforeAll(() => {
    folder = mkdtempSync(join(tmpdir(), "glowyx-icons-"));
    mkdirSync(join(folder, "parts"));
    write("parts/mark", {
      title: "Mark",
      shapes: [{ role: "line", line: [15, 15, 21, 15], clear: { circle: [18, 15, 4] } }],
    });
    write("parts/loop", { title: "Loop", shapes: [{ part: "loop" }] });
    write("moved", {
      ...about,
      id: "moved",
      shapes: [disc, { part: "mark", move: [0, 3], role: "cut" }],
    });
    write("looped", { ...about, id: "looped", shapes: [{ part: "loop" }] });
    writeFileSync(join(folder, "broken.json"), "{");
  });
  afterAll(() => rmSync(folder, { recursive: true }));

  it("bring their shapes, and move with their gap", () => {
    const { problems, shapes } = readDrawing("moved", folder);
    expect(problems).toEqual([]);
    const mark = shapes[1];
    expect(mark).toMatchObject({ role: "cut", group: 1, parts: ["mark"] });
    expect(mark?.subpaths[0]?.segments[0]?.to).toEqual([21, 18]);
    const gap = mark?.clear;
    expect(Array.isArray(gap) && gap[0]?.segments[0]?.from).toEqual([14, 18]);
  });

  it("can't contain themselves", () => {
    expect(readDrawing("looped", folder).problems.join()).toContain("contains itself");
  });

  it("are read without the other drawings, of which one may be half written", () => {
    expect(readDrawing("broken", folder).problems.join()).toContain("not valid JSON");
    expect(readDrawing("missing", folder).problems).toEqual(["there is no file missing.json"]);
  });

  it("all make sense by themselves", () => {
    const names = readdirSync(join(iconsFolder, "parts")).map((name) => name.slice(0, -5));
    expect(names.length).toBeGreaterThan(40);
    for (const part of names) expect(problemsOf({ part }), part).toEqual([]);
  });
});

it("lays a part on a body without a gap, its lines cut out", () => {
  const badge = (more: object) =>
    drawing({ ...about, shapes: [disc, { part: "badge-plus", ...more }] }, "x");
  const roles = (one: ReturnType<typeof badge>) => one.shapes.slice(1).map(({ role }) => role);
  const beside = badge({});
  expect(roles(beside)).toEqual(["line", "line"]);
  expect(beside.shapes[1]?.clear).toBeDefined();
  const inside = badge({ inside: true, move: [-6.75, -6.75] });
  expect(inside.problems).toEqual([]);
  expect(roles(inside)).toEqual(["cut", "cut"]);
  expect(inside.shapes[1]?.clear).toBeUndefined();
  expect(badge({ inside: true, clear: 1.5 }).problems[0]).toContain('"inside" is true');
});

it("makes a part larger where there is room for it, with pens as thick as before", () => {
  const on = (shape: object) => drawing({ ...about, shapes: [disc, shape] }, "x");
  const wide = on({ part: "badge-check", scale: 1.25, inside: true, move: [-6.75, -6.75] });
  expect(wide.problems).toEqual([]);
  // The middle of the badge, 18.75, ends up at 12, and its left end 1.25 times as far from it as it was.
  expect(wide.shapes[1]?.subpaths[0]?.segments[0]?.from).toEqual([8.25, 12.3125]);
  expect(on({ part: "badge-check", scale: 3 }).problems[0]).toContain('"scale" is a number');
  expect(on({ role: "cut", line: [6, 6, 9, 9], scale: 1.25 }).problems[0]).toContain("a part");
});

describe("the categories", () => {
  it("have nine drawings or more, or none at all", () => {
    const counts = new Map<string, number>();
    for (const id of drawingIds()) {
      const { category } = JSON.parse(readFileSync(join(iconsFolder, `${id}.json`), "utf8"));
      counts.set(category, (counts.get(category) ?? 0) + 1);
    }
    expect([...counts].filter(([, count]) => count < 9)).toEqual([]);
  });
});
