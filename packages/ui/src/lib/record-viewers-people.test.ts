import { describe, expect, it } from "vitest";
import { cameAt, inOrder, partOf, peopleOf, writingNews } from "./record-viewers-people.js";

const reads = (id: string, part?: string) => ({ id, doing: "reading" as const, part });
const writes = (id: string, part = "prices") => ({ id, doing: "writing" as const, part });
const isPrices = (part: string | undefined) => part === "prices";

describe("record viewers people", () => {
  it("takes the livelier of two tabs, in the place of the first", () => {
    const away = { ...writes("ana"), idle: true };
    expect(peopleOf([away, reads("ben"), reads("ana")])).toEqual([reads("ana"), reads("ben")]);
    expect(peopleOf([reads("ana"), away])).toEqual([reads("ana")]);
    expect(peopleOf([reads("ana"), writes("ana")])).toEqual([writes("ana")]);
    expect(peopleOf([reads("ana", "a"), reads("ana", "b")])).toEqual([reads("ana", "a")]);
  });

  it("sorts by arrival, and leaves two tabs of one person as they are", () => {
    const [ana, ben, again] = [reads("ana", "a"), reads("ben"), reads("ana", "b")];
    expect(inOrder([ben, ana, again], ["ana", "cleo", "ben"])).toEqual([ana, again, ben]);
  });

  it("knows only the parts that have been named", () => {
    expect(partOf({ prices: "Prices" }, "prices")).toBe("Prices");
    expect(partOf({}, "toString")).toBeUndefined();
    expect(partOf({}, undefined)).toBeUndefined();
  });

  it("lets nobody come later than now", () => {
    expect(cameAt(500, 1000)).toBe(500);
    expect(cameAt(1500, 1000)).toBe(1000);
    expect(cameAt("soon", 1000)).toBeNull();
    expect(cameAt(undefined, 1000)).toBeNull();
    expect(cameAt(Date.now() + 60_000, undefined)).toBeLessThanOrEqual(Date.now());
  });

  describe("writingNews", () => {
    it("tells nobody who was at it already, nor who only moves", () => {
      const ask = writingNews();
      expect(ask([writes("ana")], isPrices, 0)).toEqual({});
      expect(ask([writes("ana"), writes("ben", "address")], isPrices, 1)).toEqual({});
      expect(ask([writes("ana"), writes("ben")], isPrices, 2)).toEqual({});
    });

    it("tells one in ten seconds, and the others in turn while they write", () => {
      const ask = writingNews();
      ask([], isPrices, 0);
      expect(ask([writes("ana")], isPrices, 1000).tell?.id).toBe("ana");
      const three = [writes("ana"), writes("ben"), writes("cleo"), writes("dov")];
      expect(ask(three, isPrices, 3000)).toEqual({ again: 8000 });
      const two = three.filter(({ id }) => id !== "ben");
      expect(ask(two, isPrices, 11_000)).toEqual({ tell: writes("cleo"), again: 10_000 });
      expect(ask(two, isPrices, 21_000)).toEqual({ tell: writes("dov"), again: undefined });
      expect(ask(two, isPrices, 31_000)).toEqual({});
    });

    it("takes a short break for none, also of one who waits", () => {
      const ask = writingNews();
      ask([], isPrices, 0);
      ask([writes("ana")], isPrices, 1000);
      ask([writes("ana"), writes("ben")], isPrices, 2000);
      ask([], isPrices, 3000);
      expect(ask([writes("ana"), writes("ben")], isPrices, 4000)).toEqual({ again: 7000 });
      expect(ask([writes("ana"), writes("ben")], isPrices, 11_000).tell?.id).toBe("ben");
      ask([], isPrices, 20_000);
      expect(ask([writes("ana")], isPrices, 30_000).tell?.id).toBe("ana");
    });

    it("never waits longer than its pause, when the clock is set back", () => {
      const ask = writingNews();
      ask([], isPrices, 1e9);
      ask([writes("ana")], isPrices, 1e9);
      const two = [writes("ana"), writes("ben")];
      expect(ask(two, isPrices, 0)).toEqual({ again: 10_000 });
      ask([writes("ben")], isPrices, 9000);
      expect(ask(two, isPrices, 10_000).tell?.id).toBe("ben");
    });
  });
});
