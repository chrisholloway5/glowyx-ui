import { describe, expect, it } from "vitest";
import { quickest } from "../../test/quickest.js";
import { addDays, daysBetween } from "./date-utils.js";
import {
  type GanttChange,
  type GanttTaskData,
  ganttScale,
  planSpans,
  shiftDependents,
} from "./gantt-scale.js";

const task = (
  id: string,
  start?: string | null,
  end?: string | null,
  more: Partial<GanttTaskData> = {},
): GanttTaskData => ({ id, name: `Task ${id}`, start, end, ...more });

/** 2 March 2026 is a Monday. */
const day = (of: number) => addDays("2026-03-01", of - 1);

describe("ganttScale", () => {
  it("gives a task from one day to the same day the width of a day", () => {
    const scale = ganttScale({ from: day(1), to: day(31), scale: "day", unit: 24 });
    expect(scale.width).toBe(31 * 24);
    expect(scale.toX(day(1))).toBe(0);
    expect(scale.place({ start: day(2), end: day(2) })).toEqual({ x: 24, width: 24 });
    expect(scale.toX("2026-03-02T12:00")).toBe(36);
    expect(scale.toX(day(0))).toBe(-24);
  });

  it("has whole days over the night in which the clocks change", () => {
    const zone = "Europe/Vienna";
    const scale = ganttScale({
      from: day(28),
      to: day(31),
      scale: "day",
      unit: 24,
      timeZone: zone,
    });
    expect(scale.place({ start: day(29), end: day(29) }).width).toBe(24);
    const hours = ganttScale({
      from: day(28),
      to: day(31),
      scale: "hour",
      unit: 10,
      timeZone: zone,
    });
    expect(hours.width).toBe((4 * 24 - 1) * 10);
    expect(hours.place({ start: day(29), end: day(29) }).width).toBe(230);
    expect(hours.toX("2026-03-29T04:00")).toBe(240 + 30);
    expect(hours.toX("2026-03-29T04:00:00+02:00")).toBe(240 + 30);
    expect(hours.toDate(240 + 30)).toBe("2026-03-29T04:00");
    const starts = hours.ticks("minor", 240, 280).map(({ start }) => start.slice(11));
    expect(starts).toEqual(["00:00", "01:00", "03:00", "04:00"]);
  });

  it("stays at the full hours where the clocks change by half of one", () => {
    const of = (from: string, to: string) =>
      ganttScale({ from, to, scale: "hour", unit: 40, timeZone: "Australia/Lord_Howe" });
    for (const [first, last, half] of [
      ["2026-04-04", "2026-04-06", "2026-04-05T01:30"],
      ["2026-10-03", "2026-10-05", "2026-10-04T02:30"],
    ] as const) {
      const { ticks, width } = of(first, last);
      const all = ticks("minor");
      expect(all.filter(({ start }) => !start.endsWith(":00"))).toMatchObject([
        { start: half, width: 20 },
      ]);
      expect(all.reduce((sum, tick) => sum + tick.width, 0)).toBe(width);
      // The same ones, whichever part is asked for.
      for (let x = 0; x < width; x += 90)
        expect(ticks("minor", x, x + 100), `${x}`).toEqual(
          all.filter((tick) => tick.x + tick.width > x && tick.x < x + 100),
        );
    }
  });

  it("goes on behind a day that a zone left out", () => {
    // Samoa went from the 29th to the 31st when it changed sides of the date line.
    const { ticks, width } = ganttScale({
      ...{ from: "2011-12-29", to: "2012-01-01", scale: "hour", unit: 10 },
      timeZone: "Pacific/Apia",
    });
    expect(width).toBe(3 * 240);
    expect(ticks("major").map(({ start }) => start)).toEqual([
      "2011-12-29",
      "2011-12-31",
      "2012-01-01",
    ]);
  });

  it("finds the day at every place of it, in every scale", () => {
    for (const scale of ["day", "week", "month", "quarter"] as const) {
      const { toX, toDate } = ganttScale({ from: day(1), to: day(400), scale, unit: 37 });
      for (let at = 1; at < 400; at++) {
        const x = toX(day(at));
        expect(toDate(x)).toBe(day(at));
        expect(toDate((x + toX(day(at + 1))) / 2)).toBe(day(at));
      }
    }
  });

  it("reads a moment by the clocks of the zone", () => {
    const of = (timeZone: string) =>
      ganttScale({ from: day(1), to: day(9), scale: "day", unit: 24, timeZone });
    expect(of("UTC").toX("2026-03-02T23:00:00Z")).toBeCloseTo(47);
    expect(of("Europe/Vienna").toX("2026-03-02T23:00:00Z")).toBe(48);
    expect(of("Europe/Vienna").toX(new Date("2026-03-02T23:00:00Z"))).toBe(48);
    // As databases write it. Taken for the zone's own clocks, it would stand at the wrong place.
    for (const at of ["2026-03-02 23:00:00+00", "2026-03-02T23:00:00+0530", "2026-03-02T23:00-05"])
      expect(() => of("Europe/Vienna").toX(at), at).toThrow(RangeError);
  });

  it("names the steps and what they are in, and cuts them at the ends", () => {
    const of = (scale: "week" | "month" | "quarter" | "day") =>
      ganttScale({ from: "2026-03-04", to: "2026-05-10", scale, unit: 70 });
    const weeks = of("week").ticks("minor");
    expect(weeks[0]).toEqual({ start: "2026-03-02", x: 0, width: 50 });
    expect(weeks[1]).toEqual({ start: "2026-03-09", x: 50, width: 70 });
    expect(weeks).toHaveLength(10);
    expect(
      of("day")
        .ticks("major")
        .map(({ start }) => start),
    ).toEqual(["2026-03-01", "2026-04-01", "2026-05-01"]);
    expect(
      of("quarter")
        .ticks("minor")
        .map(({ start }) => start),
    ).toEqual(["2026-01-01", "2026-04-01"]);
    expect(
      of("month")
        .ticks("major")
        .map(({ start }) => start),
    ).toEqual(["2026-01-01"]);
    for (const level of ["minor", "major"] as const) {
      for (const scale of ["day", "week", "month", "quarter"] as const) {
        const { width, ticks } = of(scale);
        const all = ticks(level);
        expect(all.reduce((sum, tick) => sum + tick.width, 0)).toBeCloseTo(width, 6);
        all.forEach((tick, at) => {
          const before = all[at - 1];
          expect(tick.x).toBeCloseTo(before ? before.x + before.width : 0, 6);
        });
      }
    }
  });

  it("begins a week on the day it is told", () => {
    const { ticks } = ganttScale({
      from: day(4),
      to: day(9),
      scale: "week",
      unit: 70,
      weekStartsOn: 0,
    });
    expect(ticks("minor").map(({ start }) => start)).toEqual([day(1), day(8)]);
  });

  it("gives only the steps of the part that is asked for", () => {
    const { ticks } = ganttScale({ from: day(1), to: day(3000), scale: "day", unit: 10 });
    expect(ticks("minor", 100, 130).map(({ start }) => start)).toEqual([day(11), day(12), day(13)]);
    expect(ticks("minor", 40, 40)).toEqual([]);
  });

  it("comes to an end with ends the wrong way round, all of time in hours, and odd numbers", () => {
    expect(ganttScale({ from: day(9), to: day(1), scale: "day", unit: 10 }).width).toBe(90);
    const all = ganttScale({ from: "0001-01-01", to: "9999-12-31", scale: "hour", unit: 5 });
    expect(all.ticks("minor").length).toBe(20_000);
    for (const x of [Number.NaN, 1e300, -1e300, Number.POSITIVE_INFINITY])
      expect(all.toDate(x)).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/);
    for (const unit of [0, -3, Number.NaN, Number.POSITIVE_INFINITY])
      expect(ganttScale({ from: day(1), to: day(2), scale: "day", unit }).width).toBe(2);
    expect(() => ganttScale({ from: "soon", to: day(2), scale: "day", unit: 1 })).toThrow(
      RangeError,
    );
    const last = ganttScale({ from: "9999-12-01", to: "9999-12-31", scale: "month", unit: 30 });
    expect(last.ticks("minor").length).toBeLessThan(3);
  });
});

describe("planSpans", () => {
  it("counts both ends of a task", () => {
    const { spans } = planSpans([task("a", day(2), day(2)), task("b", day(28), day(30))]);
    expect(spans.get("a")).toEqual({ start: day(2), end: day(2), days: 1, progress: 0 });
    expect(spans.get("b")?.days).toBe(3);
  });

  it("works out a group from its parts, however deep, and weighs its progress by their length", () => {
    const { spans } = planSpans([
      task("all"),
      task("inner", null, null, { parent: "all" }),
      task("a", day(2), day(4), { parent: "inner", progress: 100 }),
      task("b", day(9), day(9), { parent: "inner", progress: 0 }),
      task("c", day(1), day(4), { parent: "all", progress: 50 }),
      task("done", day(20), day(20), { parent: "all", milestone: true, progress: 100 }),
    ]);
    expect(spans.get("inner")).toEqual({ start: day(2), end: day(9), days: 8, progress: 75 });
    // Four days of 75 and four of 50.
    expect(spans.get("all")).toEqual({ start: day(1), end: day(20), days: 20, progress: 62.5 });
  });

  it("keeps what a group says of itself", () => {
    const { spans } = planSpans([
      task("group", day(1), day(30), { progress: 10 }),
      task("a", day(2), day(4), { parent: "group", progress: 100 }),
    ]);
    expect(spans.get("group")).toMatchObject({ days: 30, progress: 10 });
  });

  it("has no place for a task without dates, or with a day that there isn't", () => {
    const { spans, links } = planSpans([
      task("a"),
      task("b", "2026-02-30"),
      task("group"),
      task("c", null, day(4), { parent: "group", after: ["a"] }),
    ]);
    expect([...spans.keys()]).toEqual([]);
    expect(links).toEqual([{ from: "a", to: "c", state: "kept" }]);
  });

  it("calls a link broken when the later task begins too early", () => {
    const state = (a: GanttTaskData, b: GanttTaskData) => planSpans([a, b]).links[0]?.state;
    const first = task("a", day(2), day(6));
    expect(state(first, task("b", day(7), day(8), { after: ["a"] }))).toBe("kept");
    expect(state(first, task("b", day(6), day(8), { after: ["a"] }))).toBe("broken");
    // A release may stand on the day on which the work ends, and what follows it begins on the next.
    const release = task("b", day(6), null, { after: ["a"], milestone: true });
    expect(state(first, release)).toBe("kept");
    const next = (start: number) =>
      planSpans([first, release, task("c", day(start), day(20), { after: ["b"] })]).links[1]?.state;
    expect(next(6)).toBe("broken");
    expect(next(7)).toBe("kept");
    // One that waits for nothing is at the beginning of its day.
    const kickOff = task("a", day(2), null, { milestone: true });
    expect(state(kickOff, task("b", day(2), day(3), { after: ["a"] }))).toBe("kept");
  });

  it("ends in a circle, names it, and leaves its links out", () => {
    const { loops, links, spans } = planSpans([
      task("a", day(1), day(2), { after: ["c"] }),
      task("b", day(3), day(4), { after: ["a", "x"] }),
      task("c", day(5), day(6), { after: ["b"] }),
      task("x", day(1), day(1)),
      task("self", day(1), day(1), { after: ["self", "nobody"] }),
    ]);
    expect(loops).toEqual([["a", "b", "c"], ["self"]]);
    expect(links.filter(({ state }) => state === "loop")).toHaveLength(4);
    expect(links.find(({ from }) => from === "x")?.state).toBe("kept");
    expect(spans.size).toBe(5);
  });

  it("finds a task that waits for its own group, and groups that are parts of each other", () => {
    expect(
      planSpans([task("group"), task("a", day(1), day(2), { parent: "group", after: ["group"] })])
        .loops,
    ).toEqual([["group", "a"]]);
    const { loops, spans } = planSpans([
      task("a", null, null, { parent: "b" }),
      task("b", null, null, { parent: "a" }),
      task("c", day(1), day(2), { parent: "b" }),
      task("d", day(1), day(2), { parent: "d" }),
    ]);
    expect(loops).toEqual([["a", "b"], ["d"]]);
    expect(spans.get("b")?.days).toBe(2);
  });

  it("takes odd ids for what they are, and the first of two alike", () => {
    const { spans, links } = planSpans([
      task("__proto__", day(1), day(2)),
      task("constructor", day(3), day(4), { after: ["__proto__", "__proto__", "toString"] }),
      task("constructor", day(8), day(9), { after: ["__proto__"] }),
    ]);
    expect(spans.get("constructor")?.start).toBe(day(3));
    expect(links).toEqual([{ from: "__proto__", to: "constructor", state: "kept" }]);
  });
});

describe("shiftDependents", () => {
  const chain = [
    task("a", day(2), day(4)),
    task("b", day(5), day(6), { after: ["a"] }),
    task("c", day(12), day(13), { after: ["b"] }),
    task("d", day(2), day(3)),
  ];
  const moveA: GanttChange = { id: "a", start: day(4), end: day(6) };

  it("pushes only what has to move, and goes on down the chain", () => {
    expect(shiftDependents(chain, [moveA])).toEqual([
      moveA,
      { id: "b", start: day(7), end: day(8) },
    ]);
    const far = { id: "a", start: day(10), end: day(12) };
    expect(shiftDependents(chain, [far])).toEqual([
      far,
      { id: "b", start: day(13), end: day(14) },
      { id: "c", start: day(15), end: day(16) },
    ]);
  });

  it("moves everything behind it by as many days with the gaps kept, back as well", () => {
    expect(shiftDependents(chain, [moveA], { mode: "keep-gaps" })).toEqual([
      moveA,
      { id: "b", start: day(7), end: day(8) },
      { id: "c", start: day(14), end: day(15) },
    ]);
    const back = shiftDependents(chain, [{ id: "a", start: day(1), end: day(3) }], {
      mode: "keep-gaps",
    });
    expect(back.map(({ start }) => start)).toEqual([day(1), day(4), day(11)]);
    // The other one that it waits for stands still.
    const two = [
      ...chain.slice(0, 1),
      task("e", day(1), day(4)),
      task("f", day(5), day(5), { after: ["a", "e"] }),
    ];
    expect(
      shiftDependents(two, [{ id: "a", start: day(1), end: day(3) }], { mode: "keep-gaps" }),
    ).toHaveLength(1);
  });

  it("says nothing of a change that changes nothing, of an unknown task, or of a day that there isn't", () => {
    expect(
      shiftDependents(chain, [
        { id: "a", start: day(2), end: day(4) },
        { id: "nobody", start: day(2), end: day(4) },
        { id: "b", start: "soon", end: "later" },
      ]),
    ).toEqual([]);
  });

  it("leaves the change itself as it is, also where it breaks a link", () => {
    const early = { id: "b", start: day(3), end: day(4) };
    expect(shiftDependents(chain, [early])).toEqual([early]);
    const next = chain.map((one) => (one.id === "b" ? { ...one, ...early } : one));
    expect(planSpans(next).links[0]?.state).toBe("broken");
  });

  it("makes a Monday of a Saturday, with as many working days", () => {
    const plan = [
      task("a", day(2), day(4)),
      // Thursday to Monday: three working days.
      task("b", day(5), day(9), { after: ["a"] }),
    ];
    const longer = { id: "a", start: day(2), end: day(6) };
    expect(shiftDependents(plan, [longer], { daysOff: {} })).toEqual([
      longer,
      { id: "b", start: day(9), end: day(11) },
    ]);
    expect(
      shiftDependents(plan, [longer], { daysOff: { holidays: [day(9), day(11)] } })[1],
    ).toEqual({ id: "b", start: day(10), end: day(12) });
    // Somebody drags it onto a Saturday, and somebody else pulls its end there.
    expect(
      shiftDependents(plan, [{ id: "a", start: day(7), end: day(9) }], { daysOff: {} })[0],
    ).toEqual({ id: "a", start: day(9), end: day(11) });
    expect(
      shiftDependents(plan, [{ id: "a", start: day(2), end: day(7) }], { daysOff: {} })[0],
    ).toEqual(longer);
  });

  it("goes on where nobody ever works", () => {
    const changes = shiftDependents(chain, [moveA], {
      daysOff: { weekend: [0, 1, 2, 3, 4, 5, 6] },
    });
    expect(changes.map(({ id, start }) => [id, start])).toEqual([
      ["a", day(4)],
      ["b", day(7)],
    ]);
    expect(shiftDependents(chain, [moveA], { daysOff: { holidays: () => true } })).toHaveLength(2);
  });

  it("moves the parts with their group, and pushes them when the group waits", () => {
    const plan = [
      task("first", day(1), day(3)),
      task("group", null, null, { after: ["first"] }),
      task("a", day(4), day(5), { parent: "group" }),
      task("b", day(8), day(9), { parent: "group" }),
      task("last", day(10), day(10), { after: ["group"] }),
    ];
    const group = shiftDependents(plan, [{ id: "group", start: day(6), end: day(11) }]);
    expect(group.map(({ id, start }) => [id, start])).toEqual([
      ["a", day(6)],
      ["b", day(10)],
      ["last", day(12)],
    ]);
    const first = shiftDependents(plan, [{ id: "first", start: day(1), end: day(5) }]);
    expect(first.map(({ id, start }) => [id, start])).toEqual([
      ["first", day(1)],
      ["a", day(6)],
    ]);
  });

  it("puts a milestone on the day on which the work ends", () => {
    const plan = [
      task("a", day(2), day(4)),
      task("release", day(4), null, { after: ["a"], milestone: true }),
      task("next", day(5), day(5), { after: ["release"] }),
    ];
    const changes = shiftDependents(plan, [{ id: "a", start: day(2), end: day(9) }]);
    expect(changes.slice(1)).toEqual([
      { id: "release", start: day(9), end: day(9) },
      { id: "next", start: day(10), end: day(10) },
    ]);
  });

  it("comes to an end in a circle", () => {
    const plan = [
      task("a", day(1), day(2), { after: ["b"] }),
      task("b", day(3), day(4), { after: ["a"] }),
      task("c", day(5), day(5), { after: ["b"] }),
    ];
    expect(shiftDependents(plan, [{ id: "b", start: day(8), end: day(9) }])).toEqual([
      { id: "b", start: day(8), end: day(9) },
      { id: "c", start: day(10), end: day(10) },
    ]);
  });

  it("keeps every link that held, whatever is moved in whatever plan", () => {
    let seed = 7;
    const random = (below: number) => {
      seed = (seed * 48_271) % 2_147_483_647;
      return seed % below;
    };
    for (let round = 0; round < 300; round++) {
      const plan: GanttTaskData[] = [];
      for (let at = 0; at < 14; at++) {
        const start = random(30) + 1;
        plan.push(
          task(`${at}`, day(start), day(start + random(6)), {
            milestone: random(6) === 0,
            parent: at > 2 && random(3) === 0 ? `${random(3)}` : null,
            after: at > 3 && random(2) === 0 ? [`${random(at)}`] : [],
          }),
        );
      }
      // Groups are as long as their parts.
      const groups = new Set(plan.map(({ parent }) => parent));
      const tasks = plan.map((one) =>
        groups.has(one.id) ? { ...one, start: null, end: null } : one,
      );
      const moved = tasks[random(14)] as GanttTaskData;
      const span = planSpans(tasks).spans.get(moved.id);
      if (!span) continue;
      const by = random(15);
      const change = { id: moved.id, start: addDays(span.start, by), end: addDays(span.end, by) };
      const changes = new Map(shiftDependents(tasks, [change]).map((one) => [one.id, one]));
      const next = tasks.map((one) => ({ ...one, ...changes.get(one.id) }));
      const before = planSpans(tasks).links;
      planSpans(next).links.forEach(({ from, to, state }, at) => {
        if (before[at]?.state === "kept")
          expect(`${round}: ${from} ${to} ${state}`).toMatch(/kept$/);
      });
      for (const { id, start, end } of changes.values()) {
        const old = tasks.find((one) => one.id === id);
        expect(daysBetween(start, end)).toBe(
          old?.milestone ? 0 : daysBetween(old?.start as string, old?.end as string),
        );
        expect(start > (old?.start as string)).toBe(true);
      }
    }
  });

  it("is quick for a long chain, and doesn't fill the stack", () => {
    const long = (count: number) =>
      Array.from({ length: count }, (_, at) =>
        task(`${at}`, addDays("2026-01-01", at), null, { after: at ? [`${at - 1}`] : [] }),
      );
    const plan = long(2000);
    shiftDependents(plan, [{ id: "0", start: day(1), end: day(1) }]);
    const move = [{ id: "0", start: "2026-01-02", end: "2026-01-02" }];
    const time = quickest(200, () => {
      expect(shiftDependents(plan, move, { daysOff: {} })).toHaveLength(2000);
    });
    // 20 ms alone.
    expect(time).toBeLessThan(200);
    const huge = long(30_000).map((one) => ({ ...one, start: day(1) }));
    expect(planSpans(huge).loops).toEqual([]);
    const nested = Array.from({ length: 30_000 }, (_, at) =>
      task(`${at}`, null, null, { parent: `${at + 1}` }),
    );
    nested.push(task("30000", null, null, { parent: "0" }));
    expect(planSpans(nested).loops[0]).toHaveLength(30_001);
  });
});
