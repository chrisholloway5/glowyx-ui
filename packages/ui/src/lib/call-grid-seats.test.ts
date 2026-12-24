import { describe, expect, it } from "vitest";
import {
  boxShapes,
  type CallSeats,
  columnsFor,
  nextSeats,
  type SeatOptions,
  type SeatPerson,
  screenKey,
} from "./call-grid-seats.js";

const crowd = (ids: string, more: Record<string, Partial<SeatPerson>> = {}): SeatPerson[] =>
  [...ids].map((id) => ({ id, ...more[id] }));

const grid: SeatOptions = { layout: "grid", pinned: null, max: 9 };

/** Runs several changes one after the other, and shows that each is settled after one step. */
function after(steps: [SeatPerson[], Partial<SeatOptions>?][]): CallSeats {
  let seats: CallSeats | null = null;
  for (const [people, options] of steps) {
    seats = nextSeats(seats, people, { ...grid, ...options });
    expect(nextSeats(seats, people, { ...grid, ...options })).toBe(seats);
  }
  return seats as CallSeats;
}
const row = (seats: CallSeats) => seats.seats.join("");
const speaks = (id: string) => ({ [id]: { speaking: true } });

describe("nextSeats", () => {
  it("keeps everybody's place when somebody speaks, or when the app sorts its list", () => {
    expect(row(after([[crowd("abcd")], [crowd("abcd", speaks("d"))]]))).toBe("abcd");
    expect(row(after([[crowd("abcd")], [crowd("dcba")]]))).toBe("abcd");
  });

  it("shows nine of nine, and of ten eight and a count", () => {
    expect(after([[crowd("abcdefghi")]])).toMatchObject({ hidden: 0 });
    const ten = after([[crowd("abcdefghij")]]);
    expect(row(ten)).toBe("abcdefgh");
    expect(ten.hidden).toBe(2);
  });

  it("gives a hidden person who speaks the place of the one who has been silent longest", () => {
    const small = { max: 4 };
    const seats = after([
      [crowd("abcde"), small],
      [crowd("abcde", speaks("a")), small],
      [crowd("abcde", speaks("c")), small],
      [crowd("abcde", speaks("b")), small],
      [crowd("abcde", speaks("e")), small],
    ]);
    // a, c, b have spoken in this order.
    expect(row(seats)).toBe("ebc");
  });

  it("never takes the place of oneself, of a pinned person or of one who speaks", () => {
    const mine = { a: { self: true }, b: { speaking: true } };
    const options = { max: 4, pinned: "c" };
    const seats = after([
      [crowd("abcde", mine), options],
      [crowd("abcde", { ...mine, e: { speaking: true } }), options],
    ]);
    expect(row(seats)).toBe("abc");
  });

  it("brings somebody who is pinned out of the count", () => {
    const seats = after([
      [crowd("abcde"), { max: 4 }],
      [crowd("abcde"), { max: 4, pinned: "e" }],
    ]);
    expect(row(seats)).toBe("abe");
    expect(seats.large).toBe("e");
  });

  it("fills the place of somebody who leaves, and moves up when nobody waits", () => {
    expect(
      row(
        after([
          [crowd("abcde"), { max: 4 }],
          [crowd("acde"), { max: 4 }],
        ]),
      ),
    ).toBe("adce");
    expect(row(after([[crowd("abcd")], [crowd("acd")]]))).toBe("acd");
  });

  it("lets a newcomer sit down last", () => {
    expect(row(after([[crowd("bcd")], [crowd("abcd")]]))).toBe("bcda");
  });

  it("leaves the speaker's place to whoever has it until they stop", () => {
    const speaker = { layout: "speaker" } as const;
    const mine = { a: { self: true } };
    const at = (more: Record<string, Partial<SeatPerson>>): [SeatPerson[], typeof speaker] => [
      crowd("abcd", { ...mine, ...more }),
      speaker,
    ];
    expect(after([at({})]).large).toBe("b");
    expect(after([at(speaks("c"))]).large).toBe("c");
    expect(after([at(speaks("c")), at({ ...speaks("c"), ...speaks("d") })]).large).toBe("c");
    expect(after([at(speaks("c")), at(speaks("d"))]).large).toBe("d");
    expect(after([at(speaks("c")), at({})]).large).toBe("c");
    // Not by oneself.
    expect(after([at(speaks("c")), at({ a: { self: true, speaking: true } })]).large).toBe("c");
    expect(after([[crowd("a", mine), speaker]]).large).toBe("a");
  });

  it("doesn't count a voice behind a microphone that is off", () => {
    const seats = after([
      [crowd("abc", { c: { speaking: true, muted: true } }), { layout: "speaker" }],
    ]);
    expect(seats.large).toBe("a");
  });

  it("gives the large place to whichever came last, a screen or a pin", () => {
    const sharing = crowd("abc", { b: { screen: {} } });
    expect(after([[sharing]]).large).toBe(screenKey("b"));
    expect(
      after([
        [crowd("abc"), { pinned: "c" }],
        [sharing, { pinned: "c" }],
      ]).large,
    ).toBe(screenKey("b"));
    expect(after([[sharing], [sharing, { pinned: "c" }]]).large).toBe("c");
    expect(after([[sharing, { pinned: "c" }], [sharing]]).large).toBe(screenKey("b"));
    expect(after([[sharing], [crowd("abc")]]).large).toBeNull();
  });

  it("shows the latest of two screens large, and the other one when it is pinned", () => {
    const both = crowd("abc", { b: { screen: {} }, c: { screen: {} } });
    const steps: [SeatPerson[], Partial<SeatOptions>?][] = [
      [crowd("abc", { b: { screen: {} } })],
      [both],
    ];
    expect(after(steps).large).toBe(screenKey("c"));
    expect(after([...steps, [both, { pinned: screenKey("b") }]]).large).toBe(screenKey("b"));
  });

  it("leaves one's own screen small, unless it is pinned", () => {
    const own = crowd("ab", { a: { self: true, screen: {} } });
    expect(after([[own]])).toMatchObject({ large: null, screens: [screenKey("a")] });
    expect(after([[own, { pinned: screenKey("a") }]]).large).toBe(screenKey("a"));
  });

  it("holds with nobody, and with a max of one", () => {
    expect(after([[[]]])).toMatchObject({ seats: [], large: null, hidden: 0 });
    expect(after([[crowd("abc"), { max: 1 }]])).toMatchObject({ seats: ["a"], hidden: 2 });
    expect(after([[crowd("a"), { max: 1 }]])).toMatchObject({ seats: ["a"], hidden: 0 });
  });
});

describe("columnsFor", () => {
  it("makes the tiles as large as they can be", () => {
    const of = (shape: number) =>
      [1, 2, 3, 4, 5, 6, 9].map((count) => columnsFor(count, shape)).join("");
    expect(of(boxShapes.tall)).toBe("1111222");
    expect(of(boxShapes.square)).toBe("1122223");
    expect(of(boxShapes.wide)).toBe("1222333");
    expect(of(boxShapes.long)).toBe("1234335");
  });
});
