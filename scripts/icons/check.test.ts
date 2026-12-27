import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { check, checkSet, doubles, examine, judge, type Neighbours } from "./check.ts";
import { type Drawing, drawing, drawingIds, iconsFolder } from "./drawing.ts";
import { parsePath } from "./geometry.ts";
import { nearest, nodeSubpaths, trace } from "./lucide.ts";
import { alike, difference, type Print, printFrom } from "./pictures.ts";

const make = (shapes: unknown[], more: object = {}, id = "x"): Drawing =>
  drawing(
    { id, title: "X", category: "files", tags: ["one", "two", "three", "four"], shapes, ...more },
    id,
  );
const inspect = async (one: Drawing, neighbours?: Neighbours) =>
  judge(one, await examine(one), neighbours);
const names = async (shapes: unknown[], more?: object) =>
  (await inspect(make(shapes, more)))
    .filter(({ level }) => level === "mend")
    .map(({ name }) => name);

const square = { role: "body", rect: [3.75, 3.75, 16.5, 16.5, 3.75] };
const level = (y: number) => ({ role: "cut", line: [7.5, y, 16.5, y] });

describe("inspect", () => {
  it("has nothing against a drawing that keeps to the guide", async () => {
    expect(await inspect(make([square, level(8.25), level(12.75)]))).toEqual([]);
  });

  it("stops at a file that is wrong", async () => {
    expect(await inspect(make([{ role: "body" }]))).toEqual([
      { name: "file", level: "mend", text: expect.stringContaining("shape 1") },
    ]);
  });

  it("wants ink inside the margin, large enough and in the middle", async () => {
    expect(await names([{ role: "body", circle: [12, 12, 11.25] }])).toContain("area");
    expect(await names([{ role: "body", circle: [12, 12, 6.75] }])).toContain("size");
    expect(await names([{ role: "body", rect: [2.25, 2.25, 16.5, 16.5, 3.75] }])).toEqual([
      "centre",
    ]);
  });

  it("doesn't count a badge when it looks for the middle", async () => {
    expect(await names([{ part: "file" }, { part: "badge-plus" }])).toEqual([]);
  });

  it("lets a thing make room for its badge, as long as the two stand in the middle", async () => {
    const moved = { role: "body", rect: [2.25, 2.25, 16.5, 16.5, 3.75] };
    expect(await names([moved, { part: "badge-plus" }])).toEqual([]);
    const small = { role: "body", rect: [2.25, 2.25, 13.5, 13.5, 3.75] };
    expect(await names([small, { part: "badge-plus", move: [-3, -3] }])).toContain("centre");
  });

  it("finds what a badge takes away whole, as it does with every dot it touches", async () => {
    const needle = (half: number) => ({ role: "dot", rect: [6, 6, half, half, 0.75] });
    expect(await names([square, needle(9), { part: "badge-plus" }])).toContain("hidden");
    expect(await names([square, needle(6), { part: "badge-plus" }])).not.toContain("hidden");
    // A small light or wheel may go.
    const light = { role: "dot", circle: [15.75, 15.75, 1] };
    expect(await names([square, light, { part: "badge-plus" }])).not.toContain("hidden");
  });

  it("wants straight lines on whole pixels", async () => {
    const off = { role: "body", rect: [3, 3, 18, 18, 3.75] };
    const [complaint] = await inspect(make([off]));
    expect(complaint).toMatchObject({ name: "pixels", level: "mend" });
    expect(complaint?.text).toContain("x 21, y 21");
  });

  it("wants shapes to touch or to keep their distance", async () => {
    expect(await names([square, level(6)])).toContain("gap");
    expect(await names([square, { role: "cut", line: [3.75, 9.75, 20.25, 9.75] }])).toEqual([]);
  });

  it("knows what the solid style would lose", async () => {
    const lost = { role: "cut", line: [2.25, 21.75, 21.75, 21.75] };
    const bar = { role: "body", rect: [2.25, 5.25, 19.5, 12, 3.75] };
    expect(await names([bar, lost])).toContain("cut");
    expect(await names([square, { ...level(12.75), role: "line" }])).toContain("line");
  });

  it("finds openings that bold closes", async () => {
    const small = { role: "cut", circle: [12, 12, 1.25] };
    expect(await names([square, small])).toContain("opening");
    // In bold the gap around the badge is wider, and the upper half of the box is open to it.
    const box = { role: "body", rect: [2.25, 3.75, 19.5, 16.5, 3.75] };
    const half = { role: "cut", line: [2.25, 12.75, 21.75, 12.75] };
    expect(await names([box, half, { part: "badge-plus" }])).toEqual([]);
    // The same with another opening right above it, the handle of a briefcase.
    const handle = {
      role: "line",
      points: [
        [8.25, 3.75],
        [8.25, 0],
        [15.75, 0],
        [15.75, 3.75],
      ],
    };
    const shapes = [box, half, handle].map((shape) => ({ ...shape, move: [0, 2.25] }));
    expect(await names([...shapes, { part: "badge-plus" }])).not.toContain("opening");
  });

  it("counts the shapes of a thing without those of its badge", async () => {
    const dots = [7.5, 12, 16.5].flatMap((x) =>
      [7.5, 12, 16.5].map((y) => ({ role: "dot", circle: [x, y, 0.75] })),
    );
    const lines = [{ role: "line", line: [2.25, 2.25, 21.75, 2.25] }];
    const twelve = [square, ...dots, ...lines, ...lines];
    expect(await names([...twelve, { part: "badge-alert" }])).not.toContain("shapes");
    expect(await names([...twelve, ...lines])).toContain("shapes");
  });

  it("weighs the ink", async () => {
    const lines = [5.25, 8.25, 11.25, 14.25, 17.25].flatMap((at) => [
      { role: "line", line: [2.25, at, 21.75, at] },
      { role: "line", line: [at, 2.25, at, 21.75] },
    ]);
    expect(await names(lines)).toContain("weight");
  });

  it("takes a reason for an exception, and asks to drop one that isn't needed", async () => {
    const small = [{ role: "body", circle: [12, 12, 6.75] }];
    expect(await names(small, { allow: { size: "a dot is a small thing" } })).toEqual([]);
    expect(await names([square], { allow: { size: "a dot is a small thing" } })).toEqual(["allow"]);
  });

  it("takes a reason for a double, and asks to drop it once the double is gone", async () => {
    const complaints = async (one: Drawing, twins?: string[]) =>
      (await inspect(one, { twins })).map(({ name }) => name);
    expect(await complaints(make([square]), ["y"])).toContain("double");
    const reason = make([square], { allow: { double: "the badges set them apart" } });
    const others = async (twins?: string[]) =>
      (await complaints(reason, twins)).filter((name) => name === "double" || name === "allow");
    expect(await others(["y"])).toEqual([]);
    expect(await others([])).toEqual(["allow"]);
    expect(await others()).toEqual([]);
  });
});

describe("nearest", () => {
  const others = new Map([
    ["wave", trace(parsePath("M3 12c3-8 6-8 9 0s6 8 9 0"))],
    [
      "box",
      trace(nodeSubpaths([["rect", { x: "3", y: "3", width: "18", height: "18", rx: "2" }]])),
    ],
  ]);

  it("finds a copy, also one that was moved and made smaller", () => {
    const copy = nearest(trace(parsePath("M5 9c2-5.33 4-5.33 6 0s4 5.33 6 0")), others);
    expect(copy[0]?.name).toBe("wave");
    expect(copy[0]?.share).toBeGreaterThan(0.95);
  });

  it("leaves another solution alone", () => {
    const own = nearest(trace(parsePath("M3 6L21 18M3 18L21 6")), others);
    expect(own[0]?.share ?? 0).toBeLessThan(0.7);
  });
});

describe("the whole set", () => {
  let folder = "";
  const kept = () => join(folder, "kept");
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "glowyx-check-"));
    cpSync(join(iconsFolder, "parts"), join(folder, "parts"), { recursive: true });
    for (const id of ["file", "file-plus", "file-check", "file-text"]) copy(id);
  });
  afterEach(() => rmSync(folder, { recursive: true }));

  const copy = (id: string, more: object = {}) => {
    const own = JSON.parse(readFileSync(join(iconsFolder, `${id}.json`), "utf8"));
    const made = { ...own, ...more };
    writeFileSync(join(folder, `${made.id}.json`), JSON.stringify(made));
  };
  const look = async (again = false) => {
    const { complaints, fresh } = await checkSet({ folder, kept: kept(), again });
    const mends = [...complaints].flatMap(([id, own]) =>
      own.filter(({ level }) => level === "mend").map(({ name }) => `${id}: ${name}`),
    );
    return { mends, fresh: [...fresh] };
  };

  it("has nothing against the members of a family", async () => {
    expect((await look()).mends).toEqual([]);
  });

  it("finds drawings that can hardly be told apart, and titles that are there twice", async () => {
    copy("file-plus", { id: "file-add", title: "File to add" });
    copy("folder", { title: "FILE" });
    expect((await look()).mends).toEqual([
      "file: title",
      "file-add: double",
      "file-plus: double",
      "folder: title",
    ]);
  });

  it("compares the members of a family by their badges, not by the thing they share", async () => {
    const thing = { part: "mail" };
    copy("file-plus", {
      id: "mail-heart",
      title: "One",
      shapes: [thing, { part: "badge-heart" }],
    });
    copy("file-plus", {
      id: "mail-shield",
      title: "Two",
      shapes: [thing, { part: "badge-shield" }],
    });
    expect((await look()).mends).toEqual([]);
    // The same badge on the same thing stays a double, and so does a badge that only looks like it.
    const badge = join(folder, "parts", "badge-shield.json");
    writeFileSync(join(folder, "parts", "badge-ward.json"), readFileSync(badge, "utf8"));
    copy("file-plus", {
      id: "mail-ward",
      title: "Three",
      shapes: [thing, { part: "badge-ward" }],
    });
    expect((await look()).mends).toEqual(["mail-shield: double", "mail-ward: double"]);
  });

  it("compares drawings with a word by their words, not by the frame around them", async () => {
    const ring = { role: "body", circle: [12, 12, 9.75] };
    const letter = (id: string, title: string, word: string) =>
      copy("file-plus", {
        id,
        title,
        shapes: [ring, { role: "cut", letters: [word, 12, 8.25, 7.5] }],
      });
    letter("letter-e", "One", "E");
    letter("letter-f", "Two", "F");
    expect((await look()).mends).toEqual([]);
    // The same word in the same frame stays a double.
    letter("letter-f", "Two", "E");
    expect((await look()).mends).toEqual(["letter-e: double", "letter-f: double"]);
  });

  it("looks again at what has changed alone, and compares it with all others", async () => {
    expect((await look()).fresh).toHaveLength(4);
    expect((await look()).fresh).toEqual([]);
    copy("file-plus", { id: "file-add", title: "File to add" });
    expect(await look()).toEqual({
      mends: ["file-add: double", "file-plus: double"],
      fresh: ["file-add"],
    });
    copy("file-check", { tags: ["one"] });
    expect(await look()).toMatchObject({
      mends: ["file-add: double", "file-check: file", "file-plus: double"],
      fresh: ["file-check"],
    });
    expect((await look(true)).fresh).toHaveLength(5);
  });

  it("looks again at every drawing with a part that has changed", async () => {
    await look();
    const part = join(folder, "parts", "badge-plus.json");
    writeFileSync(part, `${readFileSync(part, "utf8")}\n`);
    expect((await look()).fresh).toEqual(["file-plus"]);
  });
});

it("compares only pictures with as much ink, and still finds every pair", async () => {
  const ids = drawingIds().filter((_, index) => index % 10 === 0);
  const all = new Map(await Promise.all(ids.map(async (id) => [id, await check(id)] as const)));
  const prints = new Map([...all].map(([id, { ink }]) => [id, printFrom(ink as Uint16Array)]));
  // A limit far above the set's own, so that there are many.
  const slow = ids.flatMap((id) =>
    ids
      .filter((other) => other !== id)
      .filter((other) => difference(print(id), print(other)) < 0.3)
      .map((other) => `${id} ${other}`),
  );
  function print(id: string) {
    return prints.get(id) as Print;
  }
  const quick = [...alike(prints, 0.3)].flatMap(([id, others]) => others.map((o) => `${id} ${o}`));
  expect(slow.length).toBeGreaterThan(20);
  expect(quick.sort()).toEqual(slow.sort());
  // Two cards of clubs and spades may be alike, and say so in their files.
  const twins = [...(await doubles(all)).keys()].filter((id) => !all.get(id)?.allow.double);
  expect(twins).toEqual([]);
});
