import { act, renderHook } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { AppointmentRange } from "../lib/appointment-days.js";
import { type AppointmentMonth, useAppointmentSlots } from "./use-appointment-slots.js";

const december = { month: "2026-12", first: "2026-12-01", last: "2026-12-31" };
const january = { month: "2027-01", first: "2027-01-01", last: "2027-01-31" };
const february = { month: "2027-02", first: "2027-02-01", last: "2027-02-28" };

interface Ask {
  range: AppointmentRange;
  signal: AbortSignal;
  answer: (slots: readonly string[]) => Promise<void>;
  fail: (error: unknown) => Promise<void>;
}

/** A server whose answers come when the test says so. */
function server() {
  const asked: Ask[] = [];
  const load = vi.fn(
    (range: AppointmentRange, { signal }: { signal: AbortSignal }) =>
      new Promise<readonly string[]>((resolve, reject) => {
        asked.push({
          range,
          signal,
          answer: (slots) => act(async () => resolve(slots)),
          fail: (error) => act(async () => reject(error)),
        });
      }),
  );
  return { asked, load };
}

/** Months in view, which `turnTo` changes in one go with what the hook has to know of it. */
function setUp(first: readonly AppointmentMonth[], strict = false) {
  const { asked, load } = server();
  const onError = vi.fn();
  const hook = renderHook(
    ({ timeZone }: { timeZone: string }) => {
      const [wanted, setWanted] = useState(first);
      return { ...useAppointmentSlots({ load, wanted, timeZone, onError }), setWanted };
    },
    { initialProps: { timeZone: "Europe/Berlin" }, ...(strict && { wrapper: StrictMode }) },
  );
  const { result } = hook;
  const turnTo = (...wanted: AppointmentMonth[]) =>
    act(() => {
      result.current.turn();
      result.current.setWanted(wanted);
    });
  const on = (date: string) =>
    result.current.slotsOn(date.slice(0, 7), date).map(({ start }) => start);
  return { ...hook, asked, onError, on, turnTo };
}

const christmas = "2026-12-24T09:00:00Z";
const epiphany = "2027-01-06T09:00:00Z";

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse("2026-12-01T08:00:00Z"), toFake: ["Date"] });
});
afterEach(() => {
  vi.useRealTimers();
});

it("asks for a month with a day more at both ends", async () => {
  const { asked, result, on } = setUp([december]);
  expect(result.current.stateOf("2026-12")).toBe("loading");
  expect(asked.map(({ range }) => range)).toEqual([
    { start: "2026-11-29T23:00:00.000Z", end: "2027-01-01T23:00:00.000Z" },
  ]);
  await asked[0]?.answer([christmas, "2027-01-01T09:00:00Z"]);
  expect(result.current.stateOf("2026-12")).toBe("ready");
  expect(on("2026-12-24")).toEqual([christmas]);
  // It has a slot of January, and knows nothing of the rest of it.
  expect(result.current.stateOf("2027-01")).toBe("loading");
  expect(on("2027-01-01")).toEqual([]);
});

it("calls off the request for a month left behind, and takes no late answer from it", async () => {
  const { asked, result, turnTo, on } = setUp([december]);
  turnTo(january);
  expect(asked).toHaveLength(2);
  expect(asked[0]?.signal.aborted).toBe(true);
  expect(asked[1]?.signal.aborted).toBe(false);
  await asked[1]?.answer([epiphany]);
  await asked[0]?.answer([christmas]);
  expect(on("2027-01-06")).toEqual([epiphany]);
  expect(result.current.stateOf("2026-12")).toBe("loading");
});

it("lets a request run on when a second month is wanted beside it", async () => {
  const { asked, turnTo } = setUp([december]);
  turnTo(december, january);
  expect(asked).toHaveLength(2);
  expect(asked[0]?.signal.aborted).toBe(false);
  turnTo(january);
  expect(asked).toHaveLength(2);
  expect(asked.map(({ signal }) => signal.aborted)).toEqual([true, false]);
});

it("keeps what was loaded for five minutes", async () => {
  const { asked, result, turnTo, rerender, on } = setUp([december]);
  await asked[0]?.answer([christmas]);
  turnTo(january);
  await asked[1]?.answer([]);
  vi.setSystemTime(Date.now() + 4.9 * 60_000);
  turnTo(december);
  expect(asked).toHaveLength(2);
  expect(on("2026-12-24")).toEqual([christmas]);
  vi.setSystemTime(Date.now() + 0.2 * 60_000);
  // Not under the eyes of who reads it.
  rerender({ timeZone: "Europe/Berlin" });
  expect(result.current.stateOf("2026-12")).toBe("ready");
  turnTo(january);
  turnTo(december);
  expect(result.current.stateOf("2026-12")).toBe("loading");
  expect(asked).toHaveLength(4);
});

it("says that a load has failed, and asks again when told to, or on the way back", async () => {
  const { asked, result, turnTo, rerender, onError } = setUp([december]);
  const error = new Error("offline");
  await asked[0]?.fail(error);
  expect(result.current.stateOf("2026-12")).toBe("error");
  expect(onError).toHaveBeenCalledWith(error);
  rerender({ timeZone: "Europe/Berlin" });
  expect(asked).toHaveLength(1);
  act(() => result.current.retry());
  expect(result.current.stateOf("2026-12")).toBe("loading");
  expect(asked).toHaveLength(2);
  await asked[1]?.fail(error);
  turnTo(january);
  turnTo(december);
  expect(result.current.stateOf("2026-12")).toBe("loading");
  expect(asked).toHaveLength(4);
});

it("says nothing of a request that it has called off itself", async () => {
  const { asked, turnTo, onError } = setUp([december]);
  turnTo(january);
  await asked[0]?.fail(new DOMException("aborted", "AbortError"));
  expect(onError).not.toHaveBeenCalled();
});

it("keeps the old slots in view while it asks anew, and when that fails", async () => {
  const { asked, result, on, onError } = setUp([december]);
  await asked[0]?.answer([christmas]);
  act(() => result.current.refresh());
  expect(asked).toHaveLength(2);
  expect(result.current.stateOf("2026-12")).toBe("ready");
  expect(on("2026-12-24")).toEqual([christmas]);
  await asked[1]?.answer([]);
  expect(on("2026-12-24")).toEqual([]);
  act(() => result.current.refresh());
  await asked[2]?.fail(new Error("offline"));
  expect(result.current.stateOf("2026-12")).toBe("ready");
  expect(onError).toHaveBeenCalledTimes(1);
});

it("takes the newest answer of two for one month", async () => {
  const { asked, result, on } = setUp([december]);
  act(() => result.current.refresh());
  expect(asked[0]?.signal.aborted).toBe(true);
  await asked[1]?.answer([christmas]);
  await asked[0]?.answer([]);
  expect(on("2026-12-24")).toEqual([christmas]);
});

it("needs no other request for another zone, but for one beyond the day over", async () => {
  const late = "2026-12-24T23:30:00Z";
  const { asked, result, rerender, on } = setUp([december]);
  await asked[0]?.answer([late]);
  expect(on("2026-12-25")).toEqual([late]);
  rerender({ timeZone: "America/New_York" });
  expect(on("2026-12-24")).toEqual([late]);
  rerender({ timeZone: "Pacific/Pago_Pago" });
  expect(asked).toHaveLength(1);
  // What was asked for in Samoa ends before December does in Kiribati.
  act(() => result.current.refresh());
  await asked[1]?.answer([late]);
  rerender({ timeZone: "Pacific/Kiritimati" });
  expect(result.current.stateOf("2026-12")).toBe("loading");
  expect(asked).toHaveLength(3);
});

it("takes an answer that is there at once, and an error thrown at once", async () => {
  const onError = vi.fn();
  const { result, rerender } = renderHook(
    ({ load }) =>
      useAppointmentSlots({ load, wanted: [december], timeZone: "Europe/Berlin", onError }),
    { initialProps: { load: (): readonly string[] => [christmas] } },
  );
  await act(async () => {});
  expect(result.current.stateOf("2026-12")).toBe("ready");
  rerender({
    load: () => {
      throw new Error("no");
    },
  });
  // Another function is no reason to ask again: most are written in the render.
  expect(result.current.stateOf("2026-12")).toBe("ready");
  await act(async () => result.current.refresh());
  expect(onError).toHaveBeenCalledWith(new Error("no"));
});

it("works in Strict Mode, and calls off what runs when it goes", async () => {
  const { asked, result, unmount } = setUp([december, february], true);
  const running = asked.filter(({ signal }) => !signal.aborted);
  expect(running).toHaveLength(2);
  await running[0]?.answer([christmas]);
  expect(result.current.stateOf("2026-12")).toBe("ready");
  unmount();
  expect(running[1]?.signal.aborted).toBe(true);
});

it("takes slots that are given for every month, and waits while they are null", () => {
  const { result, rerender } = renderHook(
    ({ slots }) => useAppointmentSlots({ slots, wanted: [december], timeZone: "Europe/Berlin" }),
    { initialProps: { slots: null as readonly string[] | null } },
  );
  expect(result.current.stateOf("2026-12")).toBe("loading");
  rerender({ slots: [christmas, epiphany] });
  expect(result.current.stateOf("2027-01")).toBe("ready");
  expect(result.current.slotsOn("2027-01", "2027-01-06")).toHaveLength(1);
  expect(result.current.given?.size).toBe(2);
});
