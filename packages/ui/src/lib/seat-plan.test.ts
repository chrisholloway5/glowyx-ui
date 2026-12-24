import { afterEach, describe, expect, it, vi } from "vitest";
import {
  bestSeats,
  lonelySeats,
  nextSeat,
  type Seat,
  type SeatBlockOptions,
  type SeatDirection,
  seatBlock,
} from "./seat-plan.js";

const block = (options: Partial<SeatBlockOptions> = {}) =>
  seatBlock({ rows: 1, perRow: 10, ...options });
/** One row, a letter for each seat: free, taken, held, blocked, a place for a wheelchair or a companion. */
function row(plan: string, name = "A", y = 0): Seat[] {
  const status = { f: "free", t: "taken", h: "held", b: "blocked" } as const;
  return [...plan].flatMap((letter, x) =>
    letter === " "
      ? []
      : {
          id: `${name}${x + 1}`,
          row: name,
          number: x + 1,
          x,
          y,
          zone: "",
          status: status[letter as keyof typeof status] ?? "free",
          note: { w: "wheelchair", c: "companion" }[letter],
        },
  );
}
const walk = (seats: Seat[], id: string, ...directions: SeatDirection[]) =>
  directions.reduce((at, direction) => nextSeat(seats, at, direction), id);

afterEach(() => vi.restoreAllMocks());

describe("seatBlock", () => {
  it("names the rows and leaves the aisles free", () => {
    const seats = block({ rows: 2, perRow: 4, aisleAfter: 2, zone: "stalls" });
    expect(seats.map(({ id }) => id).slice(3, 5)).toEqual(["stalls-A-4", "stalls-B-1"]);
    expect(seats.slice(0, 4).map(({ x }) => x)).toEqual([0, 1, 3, 4]);
    expect(seats[4]).toEqual({
      id: "stalls-B-1",
      row: "B",
      number: 1,
      x: 0,
      y: 1,
      zone: "stalls",
      status: "free",
    });
  });

  it("goes on after Z, and takes names of your own", () => {
    const names = (rows: SeatBlockOptions["rows"]) =>
      block({ rows, perRow: 1 }).map((seat) => seat.row);
    expect(names(28).slice(24)).toEqual(["Y", "Z", "AA", "AB"]);
    expect(names(["1", "2", "14"])).toEqual(["1", "2", "14"]);
  });

  it("numbers from the left, from the right, and odd and even from the middle", () => {
    const numbers = (options: Partial<SeatBlockOptions>) =>
      block({ perRow: 5, ...options }).map(({ number }) => number);
    expect(numbers({})).toEqual([1, 2, 3, 4, 5]);
    expect(numbers({ numbering: "right" })).toEqual([5, 4, 3, 2, 1]);
    expect(numbers({ numbering: "odd-even" })).toEqual([5, 3, 1, 2, 4]);
    expect(numbers({ numbering: "odd-even", perRow: 4 })).toEqual([3, 1, 2, 4]);
    // The block beside another one goes on with its numbers.
    expect(numbers({ perRow: 2, firstNumber: 11 })).toEqual([11, 12]);
  });

  it("brings the ends of a curved row nearer to the stage, from its origin on", () => {
    const seats = block({ perRow: 5, curve: 2, origin: { x: 10, y: 3 } });
    expect(seats.map(({ x }) => x)).toEqual([10, 11, 12, 13, 14]);
    expect(seats.map(({ y }) => y)).toEqual([3, 4.5, 5, 4.5, 3]);
    expect(block({ perRow: 1, curve: 2 })[0]).toMatchObject({ x: 0, y: 2 });
  });
});

describe("nextSeat", () => {
  it("goes to the neighbour, over an aisle and past what is taken", () => {
    const seats = [...row("ftf  ff"), ...row("fffffff", "B", 1)];
    expect(walk(seats, "A1", "right")).toBe("A2");
    expect(walk(seats, "A3", "right")).toBe("A6");
    expect(walk(seats, "A6", "left")).toBe("A3");
    expect(walk(seats, "A3", "down")).toBe("B3");
  });

  it("stays in a curved row from one end to the other", () => {
    const seats = block({ rows: 5, perRow: 14, aisleAfter: [4, 10], curve: 4 });
    const right = Array<SeatDirection>(13).fill("right");
    expect(walk(seats, "C-1", ...right)).toBe("C-14");
    expect(walk(seats, "C-14", ...right.map(() => "left" as const))).toBe("C-1");
    expect(walk(seats, "C-1", "up", "up")).toBe("A-1");
  });

  it("stays at the edge", () => {
    const seats = block({ rows: 2, perRow: 3 });
    for (const [id, direction] of [
      ["A-1", "left"],
      ["A-1", "up"],
      ["B-3", "right"],
      ["B-3", "down"],
    ] as const) {
      expect(nextSeat(seats, id, direction)).toBe(id);
    }
    expect(nextSeat(seats, "nowhere", "left")).toBe("nowhere");
  });

  it("is no dead end where a seat of another row lies that way", () => {
    const seats = [...row(" ff"), ...row("ffff", "B", 1)];
    expect(walk(seats, "A3", "right")).toBe("B4");
    expect(walk(seats, "B1", "up")).toBe("A2");
  });

  it("comes back to where it was between rows that are set off by half a seat", () => {
    const seats = [...row("ffff"), ...row("ffff", "B", 1).map((s) => ({ ...s, x: s.x + 0.5 }))];
    expect(walk(seats, "A2", "down", "up", "down", "up")).toBe("A2");
  });

  it("goes round an arena, and not across it", () => {
    const ring = (radius: number, name: string) =>
      Array.from({ length: Math.floor(2 * Math.PI * radius) }, (_, i) => {
        const angle = (i / Math.floor(2 * Math.PI * radius)) * 2 * Math.PI;
        const place = { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
        return { id: `${name}${i}`, row: name, number: i, zone: "", status: "free", ...place };
      }) as Seat[];
    const seats = [...ring(6, "in"), ...ring(7, "out")];
    // The first of each ring is the one furthest to the right.
    expect(nextSeat(seats, "out0", "left")).toBe("in0");
    expect(nextSeat(seats, "out0", "down")).toBe("out1");
  });
});

describe("bestSeats", () => {
  it("gives neighbours in the middle, a third back from the front", () => {
    const seats = block({ rows: 10, perRow: 10 });
    expect(bestSeats(seats, 4)).toEqual(["D-4", "D-5", "D-6", "D-7"]);
    expect(bestSeats(seats, 1)).toEqual(["D-5"]);
  });

  it("puts no aisle between them", () => {
    const seats = block({ rows: 1, perRow: 10, aisleAfter: 5 });
    expect(bestSeats(seats, 4)).toEqual(["A-2", "A-3", "A-4", "A-5"]);
    expect(bestSeats(seats, 6)).toBeNull();
  });

  it("takes held and blocked seats for taken", () => {
    expect(bestSeats(row("ffhfbff"), 2)).toEqual(["A1", "A2"]);
    expect(bestSeats(row("fhfbft"), 2)).toBeNull();
  });

  it("splits a group only when it is told to, and leaves nobody alone if it can", () => {
    const seats = row("ffftfftf");
    expect(bestSeats(seats, 4)).toBeNull();
    expect(bestSeats(seats, 4, { together: false })?.sort()).toEqual(["A2", "A3", "A5", "A6"]);
    // With enough of them side by side there is nothing to split.
    expect(bestSeats(seats, 3, { together: false })).toEqual(["A1", "A2", "A3"]);
    expect(bestSeats(seats, 7, { together: false })).toBeNull();
  });

  it("looks in one zone, and never mixes two", () => {
    const seats = [
      ...block({ perRow: 6, zone: "stalls" }),
      ...block({ perRow: 6, zone: "side", origin: { x: 6, y: 0 } }),
    ];
    expect(bestSeats(seats, 2, { zone: "side" })).toEqual(["side-A-3", "side-A-4"]);
    expect(bestSeats(seats, 2)).toEqual(["stalls-A-5", "stalls-A-6"]);
    expect(bestSeats(seats, 7)).toBeNull();
    expect(bestSeats(seats, 1, { zone: "balcony" })).toBeNull();
  });

  it("never gives a place for a wheelchair unasked", () => {
    const seats = row("fwcff");
    expect(bestSeats(seats, 2)).toEqual(["A4", "A5"]);
    expect(bestSeats(seats, 3)).toBeNull();
    expect(bestSeats(seats, 4, { together: false })).toBeNull();
  });

  it("gives such places when they are asked for, one of each kind at least", () => {
    const seats = row("fccwff");
    const notes = ["wheelchair", "companion"];
    expect(bestSeats(seats, 2, { notes })).toEqual(["A3", "A4"]);
    expect(bestSeats(seats, 1, { notes: ["wheelchair"] })).toEqual(["A4"]);
    expect(bestSeats(row("fccff"), 2, { notes })).toBeNull();
  });

  it("would rather leave no single seat over", () => {
    // Two in the very middle would leave one at the side.
    expect(bestSeats(row("ffff"), 2)).toEqual(["A1", "A2"]);
  });

  it("gives nobody nothing", () => {
    expect(bestSeats(row("fff"), 0)).toEqual([]);
    expect(bestSeats([], 2)).toBeNull();
  });
});

describe("lonelySeats", () => {
  it("finds the one between two groups", () => {
    expect(lonelySeats(row("tffffff"), ["A3", "A4"])).toEqual(["A2"]);
    expect(lonelySeats(row("fffffff"), ["A2", "A5", "A6"])).toEqual(["A1", "A7"]);
    expect(lonelySeats(row("fffffff"), ["A1", "A2"])).toEqual([]);
  });

  it("counts an aisle as the end of the row", () => {
    expect(lonelySeats(row("fff fff"), ["A2", "A1"])).toEqual(["A3"]);
  });

  it("leaves out one that was alone before", () => {
    expect(lonelySeats(row("tftffff"), ["A4", "A5"])).toEqual([]);
  });

  it("leaves out the last one of a row where everything else is gone", () => {
    expect(lonelySeats(row("tttffft"), ["A4", "A5"])).toEqual([]);
    expect(lonelySeats(row("tttffft"), ["A5"])).toEqual(["A4", "A6"]);
  });

  it("says nothing of a place for a wheelchair", () => {
    expect(lonelySeats(row("wffff"), ["A2", "A3"])).toEqual([]);
  });

  it("sees a neighbour in another zone of the same row", () => {
    const seats = row("fff").map((seat, i) => ({ ...seat, zone: i < 2 ? "near" : "far" }));
    expect(lonelySeats([...seats, ...row("ff", "B", 1)], ["A1"])).toEqual([]);
  });
});

it("warns once of two seats with one id", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const seats = [...block({ perRow: 2 }), ...block({ perRow: 2, origin: { x: 5, y: 0 } })];
  nextSeat(seats, "A-1", "right");
  nextSeat(seats, "A-1", "right");
  expect(warn).toHaveBeenCalledOnce();
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('"A-1"'));
});

it("answers for 3,000 seats at once", () => {
  const seats = block({ rows: 50, perRow: 60, aisleAfter: [15, 45], curve: 5 });
  const began = performance.now();
  bestSeats(seats, 6);
  lonelySeats(seats, ["Z-20"]);
  nextSeat(seats, "Z-20", "up");
  // A frame is 16 ms; the test's machine may be busy.
  expect(performance.now() - began).toBeLessThan(300);
});
