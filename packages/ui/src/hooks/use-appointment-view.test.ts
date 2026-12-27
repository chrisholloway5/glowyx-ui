import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { AppointmentRange } from "../lib/appointment-days.js";
import { type UseAppointmentViewOptions, useAppointmentView } from "./use-appointment-view.js";

const settings = {
  timeZone: "Europe/Berlin",
  now: Date.parse("2026-12-10T08:00:00Z"),
  today: "2026-12-10",
  chosenDay: null,
  unit: "month",
  weekStartsOn: 1,
} as const;

function setUp(options: Partial<UseAppointmentViewOptions<{ start: string }>>) {
  return renderHook(
    (props: Partial<UseAppointmentViewOptions<{ start: string }>>) =>
      useAppointmentView<{ start: string }>({ ...settings, ...options, ...props }),
    { initialProps: {} },
  );
}

const settle = () => act(async () => {});
/** A server that has these. */
const withAll = (...all: string[]) =>
  vi.fn(async ({ start, end }: AppointmentRange) =>
    all.filter((each) => each >= start && each < end),
  );

it("opens the first free day, and says when it had to go on for it", async () => {
  const { result } = setUp({ load: withAll("2027-01-04T09:00:00.000Z") });
  expect(result.current).toMatchObject({ month: "2026-12", day: null, state: "loading" });
  await settle();
  await settle();
  expect(result.current).toMatchObject({
    ...{ month: "2027-01", day: "2027-01-04", opening: "2027-01-04", state: "ready" },
    page: { start: "2027-01-01", end: "2027-01-31" },
  });
  expect(result.current.countOn("2027-01-04")).toBe(1);
  expect(result.current.countOn("2027-01-05")).toBe(0);
  expect(result.current.countOn("2027-03-01")).toBeNull();
});

it("knows nothing before it knows what day it is", () => {
  const load = withAll();
  const { result, rerender } = setUp({ load, now: null, today: null });
  expect(result.current).toMatchObject({ page: null, day: null, state: "loading" });
  expect(load).not.toHaveBeenCalled();
  rerender({ now: settings.now, today: settings.today });
  expect(load).toHaveBeenCalledTimes(1);
});

it("begins with the day of the chosen time, and goes where that goes", async () => {
  const load = withAll("2026-12-14T09:00:00.000Z", "2027-02-03T09:00:00.000Z");
  const { result, rerender } = setUp({ load, chosenDay: "2027-02-03" });
  await settle();
  expect(load).toHaveBeenCalledTimes(1);
  expect(result.current).toMatchObject({ month: "2027-02", day: "2027-02-03", opening: null });
  rerender({ chosenDay: "2026-12-14" });
  expect(result.current).toMatchObject({ month: "2026-12", day: "2026-12-14" });
  // Without a choice the day stays open.
  rerender({ chosenDay: null });
  expect(result.current.day).toBe("2026-12-14");
});

it("opens the first free day of the month that somebody turns to", async () => {
  const load = withAll("2026-12-14T09:00:00.000Z", "2027-01-07T09:00:00.000Z");
  const { result } = setUp({ load });
  await settle();
  act(() => result.current.turn("2027-01-01"));
  expect(result.current).toMatchObject({ month: "2027-01", day: null, state: "loading" });
  await settle();
  expect(result.current).toMatchObject({ day: "2027-01-07", opening: null });
  act(() => result.current.turn("2027-02-01"));
  await settle();
  expect(result.current).toMatchObject({
    ...{ day: null, state: "ready" },
    empty: { start: "2027-02-01", end: "2027-02-28" },
  });
});

it("keeps an open day whose times have all gone", () => {
  const slots = ["2026-12-14T09:00:00.000Z", "2026-12-15T09:00:00.000Z"];
  const { result, rerender } = setUp({ slots });
  expect(result.current.day).toBe("2026-12-14");
  rerender({ slots: slots.slice(1) });
  expect(result.current).toMatchObject({ day: "2026-12-14", state: "ready", slots: [] });
  act(() => result.current.lookOn?.());
  expect(result.current.day).toBe("2026-12-15");
  expect(result.current.lookOn).toBeUndefined();
});

it("has weeks that begin where the reader's do, and needs two months over New Year", async () => {
  const load = withAll("2026-12-30T09:00:00.000Z", "2027-01-02T09:00:00.000Z");
  const { result } = setUp({ load, unit: "week", weekStartsOn: 0 });
  await settle();
  expect(result.current).toMatchObject({
    ...{ day: "2026-12-30", opening: "2026-12-30" },
    page: { start: "2026-12-27", end: "2027-01-02" },
  });
  await settle();
  expect(load).toHaveBeenCalledTimes(2);
  expect(result.current.countOn("2027-01-02")).toBe(1);
  // The same week again, as the row says when it has got there.
  act(() => result.current.turn("2026-12-27"));
  expect(result.current.day).toBe("2026-12-30");
});

it("leaves days out that lie outside the limits", async () => {
  const slots = [
    "2026-12-09T09:00:00Z",
    "2026-12-11T09:00:00Z",
    "2026-12-15T09:00:00Z",
    "2026-12-20T09:00:00Z",
  ];
  const { result, rerender } = setUp({ slots, min: "2026-12-14", max: "2026-12-18" });
  expect(result.current.day).toBe("2026-12-15");
  expect(["2026-12-11", "2026-12-20"].map(result.current.countOn)).toEqual([0, 0]);
  expect(result.current.lookOn).toBeUndefined();
  rerender({ min: "2026-12-01" });
  expect(result.current.first).toBe("2026-12-10");
});

it("has the months of another calendar", () => {
  // A year of thirteen months of 28 days, which begins with 2026.
  const start = Date.parse("2026-01-01T00:00Z");
  const dayAt = (number: number) =>
    new Date(start + number * 86_400_000).toISOString().slice(0, 10);
  const indexOf = (date: string) =>
    Math.floor((Date.parse(`${date}T00:00Z`) - start) / 86_400_000 / 28);
  const system = {
    id: "gregory",
    monthOf: (date: string) => `0001-${String(indexOf(date) + 1).padStart(2, "0")}`,
    daysOfMonth: (month: string) =>
      Array.from({ length: 28 }, (_, day) => dayAt((Number(month.slice(5)) - 1) * 28 + day)),
    addMonths: (date: string) => date,
    addYears: (date: string) => date,
  };
  const { result } = setUp({ system, slots: ["2026-12-14T09:00:00Z"] });
  expect(result.current).toMatchObject({
    ...{ month: "0001-13", day: "2026-12-14" },
    page: { start: "2026-12-03", end: "2026-12-30" },
  });
});
