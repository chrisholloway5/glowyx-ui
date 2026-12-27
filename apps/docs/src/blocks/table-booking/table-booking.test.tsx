// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { toWallTime } from "glowyx-ui";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { TableBooking } from "./table-booking";
import * as data from "./table-booking-data";
import type { BookingRequest } from "./table-booking-desk";
import type { Booking } from "./table-booking-kept";
import { firstDay, hoursOn, startsOn, timesNear, timesOn } from "./table-booking-times";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

const { labels, times, phone } = data;
const hours = { ...data.hours, overrides: data.holidays };
const now = Date.parse(data.at ?? "");
const zone = "Europe/Lisbon";
const booking: Booking = {
  kind: "table",
  people: 6,
  day: "2026-10-09",
  start: "2026-10-09T18:00:00+01:00",
  until: "2026-10-09T20:00:00+01:00",
  name: "Ines",
  phone: "+351 912 000 000",
  wishes: "A nut allergy",
  state: "confirmed",
  code: "KX4P",
  payHref: "#pay",
};

testSectionContract(TableBooking, {
  looks: [
    { people: 9 },
    { booking },
    { booking: { ...booking, state: "asked", people: 2, wishes: "" } },
    { booking: { ...booking, kind: "waiting", start: null, until: undefined, state: "asked" } },
    { at: "2026-10-09T17:00:00+01:00", booking },
    { at: "2026-10-10T17:00:00+01:00", booking },
    { times: [] },
  ],
  optional: { place: null, phone: null, deposit: null },
  // The name of a time zone looks like a text, and is none.
  data: { ...data, hours: undefined },
  addresses: [data.place?.href?.slice(1) ?? ""],
  // Whose clock isn't the restaurant's is told so, and only the browser knows that.
  changing: "[data-abroad]",
  // What only a press, a fault or an answer brings to light.
  later: [
    data.deposit?.terms ?? "",
    ...data.holidays.map(({ label = "" }) => label),
    ...Object.values(labels).filter((label) => typeof label === "string"),
  ],
});

/** Beside a mouse, where the details open below the times. */
const wide = () =>
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query) =>
      ({
        matches: query.includes("min-width"),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
      }) as unknown as MediaQueryList,
  );
const press = (name: string | RegExp, role = "radio") =>
  fireEvent.click(screen.getByRole(role, { name }));
const fill = (who = "Ines", number = "+351 912 000 000") => {
  fireEvent.change(screen.getByLabelText(labels.name), { target: { value: who } });
  fireEvent.change(screen.getByLabelText(labels.phone), { target: { value: number } });
};
const typedIn = (label: string) => screen.getByLabelText<HTMLInputElement>(label).value;
const send = async (label: string = labels.send) => {
  await act(async () => press(label, "button"));
};

it("knows what is free for so many people, and what is not", () => {
  const on = (day: string, people: number, at = now) => {
    const { free, full } = timesOn(times, { people, day, zone, now: at });
    return [free, full.map((start) => ({ start }))].map((list) =>
      list.map(({ start }) => new Date(Date.parse(start) + 3_600_000).toISOString().slice(11, 16)),
    );
  };
  expect(on("2026-10-09", 4)).toEqual([
    ["18:00", "18:30", "21:15"],
    ["13:15", "19:00", "19:30", "20:00", "20:30"],
  ]);
  expect(on("2026-10-09", 2)[0]).toEqual(["13:15", "18:00", "18:30", "20:30", "21:15"]);
  expect(on("2026-10-09", 2, now + 3_600_000)[0]).not.toContain("13:15");
  expect(on("2026-10-10", 1)[0]).toEqual([]);
});

it("offers what is nearest to a full evening, in the order of the days", () => {
  const near = timesNear(times, { people: 2, day: "2026-10-10", zone, now });
  expect(near.map(({ start }) => toWallTime(start, zone))).toEqual([
    "2026-10-09T18:30",
    "2026-10-09T20:30",
    "2026-10-11T18:30",
    "2026-10-11T20:45",
  ]);
  const lunch = timesNear(times, { people: 2, day: "2026-10-10", zone, now, clock: "12:30" });
  expect(toWallTime(lunch.at(-1)?.start ?? "", zone)).toBe("2026-10-11T13:00");
});

it("goes by the hours of the day, on a holiday too", () => {
  expect(hoursOn(hours, "2026-10-12").spans).toEqual([]);
  expect(hoursOn(hours, "2026-10-14")).toMatchObject({ spans: [], label: "a wedding" });
  expect(startsOn(hours, "2026-10-14", 120, now)).toEqual([]);
  // Two hours from the last start is when the kitchen closes.
  expect(startsOn(hours, "2026-12-31", 120, now).at(-1)).toBe("2026-12-31T21:30:00.000Z");
  const options = { people: 2, now, days: 14, stay: 120 };
  expect(firstDay(hours, times, options)).toBe("2026-10-09");
  const night = Date.parse("2026-10-09T23:30:00+01:00");
  expect(firstDay(hours, times, { ...options, now: night })).toBe("2026-10-11");
  expect(firstDay(hours, null, { ...options, now: night })).toBe("2026-10-10");
});

it("reaches the details in three presses, and tells the terms before anything is sent", async () => {
  wide();
  const onBook = vi.fn(async () => undefined);
  render(<TableBooking onBook={onBook} />);
  press("6");
  press("18:00 until 20:00");
  const details = screen.getByRole("region", { name: labels.details });
  expect(details.textContent).toContain("Friday 9 October, 18:00 · 6 people");
  // Nothing sounds as if it were theirs before an answer has come.
  expect(details.textContent).toContain("You would have the table until 20:00.");
  expect(details.textContent).toContain("a deposit of €60.00, €10.00 for each guest");
  await send();
  expect(onBook).not.toHaveBeenCalled();
  expect(within(details).getByText(labels.nameMissing)).toBeTruthy();
  expect(within(details).getByText(labels.phoneMissing)).toBeTruthy();
  fill("Ines", "912");
  await send();
  expect(within(details).getByText(labels.phoneShort)).toBeTruthy();
  fill();
  await send();
  expect(onBook).toHaveBeenCalledWith(
    {
      id: expect.stringMatching(/^\w+-\w+$/),
      kind: "table",
      people: 6,
      day: "2026-10-09",
      start: expect.stringMatching(/^2026-10-09T17:00/),
      name: "Ines",
      phone: "+351 912 000 000",
      wishes: "",
    },
    null,
  );
  const title = screen.getByRole("heading", { name: labels.asked });
  expect(document.activeElement).toBe(title);
  expect(screen.queryByText(labels.confirmed)).toBeNull();
  expect(screen.queryByRole("button", { name: labels.cancel })).toBeNull();
});

it("calls a table booked only when the answer does", async () => {
  wide();
  render(<TableBooking onBook={async () => ({ state: "confirmed", code: "KX4P" })} />);
  press(/^21:15/);
  fill();
  await send();
  expect(document.activeElement).toBe(screen.getByRole("heading", { name: labels.confirmed }));
  expect(screen.getByText("KX4P")).toBeTruthy();
  expect(screen.getByText(/21:15 until 23:15/)).toBeTruthy();
});

it("keeps what was typed when somebody else was quicker, and takes that time away", async () => {
  wide();
  render(<TableBooking onBook={async () => ({ state: "gone" })} />);
  press(/^21:15/);
  fill();
  await send();
  expect(screen.getByText(labels.quicker("21:15"))).toBeTruthy();
  expect(screen.queryByRole("radio", { name: /^21:15/ })).toBeNull();
  press(/^18:00/);
  expect(typedIn(labels.name)).toBe("Ines");
});

it("doesn't say that it failed when nobody knows, and says what your server says", async () => {
  wide();
  const onBook = vi
    .fn()
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce("We are closed that evening.");
  render(<TableBooking onBook={onBook} />);
  press(/^21:15/);
  fill();
  await send();
  expect(screen.getByText(labels.unknown)).toBeTruthy();
  await send();
  expect(screen.queryByText(labels.unknown)).toBeNull();
  expect(screen.getByText("We are closed that evening.")).toBeTruthy();
});

it("sends a request without an answer as the same one, also after another was refused in between", async () => {
  wide();
  const sent: { start: string | null; name: string; id: string }[] = [];
  const answers = [undefined, "We are closed that evening.", undefined, "Asked.", "Asked."];
  const onBook = vi.fn(async ({ start, name, id }: BookingRequest) => {
    sent.push({ start, name, id });
    const answer = answers[sent.length - 1];
    if (!answer) throw new Error("no answer");
    return answer;
  });
  render(<TableBooking onBook={onBook} />);
  press(/^21:15/);
  fill();
  await send();
  press(/^18:00/);
  await send();
  press(/^21:15/);
  // Who it is for makes no other table of it.
  fill("Ines Prado");
  await send();
  await send();
  const [first, other, again, answered] = sent;
  expect(again).toEqual({ ...first, name: "Ines Prado" });
  expect(answered?.id).toBe(first?.id);
  expect(other?.id).not.toBe(first?.id);
  // It has an answer by now, so the next one is another request.
  await send();
  expect(sent[4]?.start).toBe(first?.start);
  expect(sent[4]?.id).not.toBe(first?.id);
});

it("sends it as the same one also after a reload, and keeps nothing of who asks", async () => {
  wide();
  const sent: BookingRequest[] = [];
  const answers = [undefined, undefined, "Asked.", "Asked.", undefined, undefined];
  const onBook = vi.fn(async (request: BookingRequest) => {
    sent.push(request);
    const answer = answers[sent.length - 1];
    if (!answer) throw new Error("no answer");
    return answer;
  });
  const visit = async (time: RegExp, props: { keepAs?: string | null } = {}) => {
    cleanup();
    render(<TableBooking onBook={onBook} {...props} />);
    press(time);
    fill();
    await send();
  };
  await visit(/^21:15/);
  expect(JSON.stringify({ ...sessionStorage })).toContain(sent[0]?.id);
  expect(JSON.stringify({ ...sessionStorage })).not.toMatch(/Ines|912/);
  await visit(/^18:00/);
  await visit(/^21:15/);
  expect(sent[1]?.id).not.toBe(sent[0]?.id);
  expect(sent[2]).toEqual(sent[0]);
  // It has an answer by now, and the other one still has none.
  await visit(/^21:15/);
  expect(sent[3]?.id).not.toBe(sent[0]?.id);
  expect(JSON.stringify({ ...sessionStorage })).toContain(sent[1]?.id);
  sessionStorage.clear();
  await visit(/^21:15/, { keepAs: null });
  await visit(/^21:15/, { keepAs: null });
  expect(sent[5]?.id).not.toBe(sent[4]?.id);
  expect(sessionStorage).toHaveLength(0);
});

it("sends a request also where the browser keeps nothing", async () => {
  wide();
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new DOMException("no", "SecurityError");
  });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("no", "SecurityError");
  });
  const onBook = vi.fn(async (_: BookingRequest) => {
    throw new Error("no answer");
  });
  render(<TableBooking onBook={onBook} />);
  press(/^21:15/);
  fill();
  await send();
  await send();
  expect(onBook.mock.calls[1]?.[0]).toEqual(onBook.mock.calls[0]?.[0]);
  vi.restoreAllMocks();
});

it("says that an answer takes long, and that nobody should send twice", async () => {
  wide();
  const onBook = vi.fn(() => new Promise<undefined>(() => {}));
  render(<TableBooking onBook={onBook} />);
  press(/^21:15/);
  fill();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    await send();
    expect(onBook).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(labels.slow)).toBeNull();
    await act(async () => vi.advanceTimersByTime(10_000));
    expect(screen.getByText(labels.slow)).toBeTruthy();
  } finally {
    vi.useRealTimers();
  }
});

it("tells an answer also when the sheet was closed on the way", async () => {
  vi.restoreAllMocks();
  let answer = (_: string) => {};
  const onBook = () => new Promise<string>((resolve) => (answer = resolve));
  render(<TableBooking onBook={onBook} />);
  press(/^21:15/);
  await screen.findByRole("dialog", { name: labels.details });
  fill();
  await send();
  fireEvent.keyDown(screen.getByLabelText(labels.name), { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await act(async () => answer("We are closed that evening."));
  expect(screen.getByText("We are closed that evening.")).toBeTruthy();
});

it("offers near times and the waiting list on a full day", async () => {
  wide();
  const onBook = vi.fn(async () => undefined);
  render(<TableBooking onBook={onBook} />);
  press(/Saturday.*10.*Full/, "button");
  expect(screen.getByText(labels.empty("Saturday 10 October", "2 people"))).toBeTruthy();
  press(labels.waitingList, "button");
  fireEvent.change(screen.getByLabelText(labels.wishedTime), {
    target: { value: times.find(({ start }) => start.startsWith("2026-10-10T19:00"))?.start },
  });
  fill();
  await send(labels.sendWaiting);
  expect(onBook).toHaveBeenCalledWith(
    expect.objectContaining({ kind: "waiting", day: "2026-10-10" }),
    null,
  );
  expect(document.activeElement).toBe(screen.getByRole("heading", { name: labels.askedWaiting }));
  cleanup();
  render(<TableBooking onBook={onBook} />);
  press(/Saturday.*10.*Full/, "button");
  press("Sunday 11 October, 18:30", "button");
  expect(screen.getByRole("radio", { name: /^18:30/ }).getAttribute("aria-checked")).toBe("true");
  expect(screen.getByRole("region", { name: labels.details }).textContent).toContain(
    "Sunday 11 October, 18:30",
  );
});

it("turns more than eight into a request, on a holiday far ahead too", async () => {
  wide();
  const onBook = vi.fn(async () => undefined);
  render(<TableBooking onBook={onBook} booking={null} />);
  press(labels.more);
  expect(screen.getByRole<HTMLInputElement>("textbox", { name: labels.howMany }).value).toBe("9");
  expect(screen.getByText(labels.group)).toBeTruthy();
  expect(screen.getByRole("option", { name: "19:00", selected: true })).toBeTruthy();
  press(labels.goOn, "button");
  fill();
  await send(labels.sendGroup);
  expect(onBook).toHaveBeenCalledWith(
    expect.objectContaining({ kind: "group", people: 9, day: "2026-10-09" }),
    null,
  );
  expect(screen.getByRole("heading", { name: labels.askedGroup })).toBeTruthy();
});

it("changes a booking with what it was, and leaves it as it is", async () => {
  wide();
  const onBook = vi.fn(async () => undefined);
  render(<TableBooking onBook={onBook} booking={booking} />);
  press(labels.change, "button");
  expect(document.activeElement).toBe(
    screen.getByText(/^You are changing: Friday 9 October, 18:00, 6 people/),
  );
  expect(screen.getByRole("radio", { name: "6" }).getAttribute("aria-checked")).toBe("true");
  press(labels.keep, "button");
  expect(document.activeElement).toBe(screen.getByRole("heading", { name: labels.confirmed }));
  press(labels.change, "button");
  press("4");
  press(/^21:15/);
  expect(typedIn(labels.name)).toBe("Ines");
  await send(labels.sendChange);
  expect(onBook).toHaveBeenCalledWith(expect.objectContaining({ people: 4 }), booking);
  // The change is asked for, whatever the booking was before, and that one holds until it is confirmed.
  expect(screen.getByRole("heading", { name: labels.asked })).toBeTruthy();
  expect(screen.getByText("KX4P")).toBeTruthy();
  const first = "Friday 9 October, 18:00, 6 people";
  expect(screen.getByText(labels.askedChangeText(first))).toBeTruthy();
  expect(screen.queryByText(labels.askedText)).toBeNull();
  // A change of the change is still one of the first.
  press(labels.change, "button");
  press(/^18:00/);
  await send(labels.sendChange);
  expect(screen.getByText(labels.askedChangeText(first))).toBeTruthy();
});

it("shows what becomes of a booking while its page is open", () => {
  const asked: Booking = { ...booking, state: "asked" };
  const { rerender } = render(<TableBooking booking={asked} />);
  expect(screen.getByRole("heading", { name: labels.asked })).toBeTruthy();
  rerender(<TableBooking booking={{ ...asked, state: "confirmed" }} />);
  expect(screen.getByRole("heading", { name: labels.confirmed })).toBeTruthy();
  rerender(<TableBooking booking={{ ...asked, state: "cancelled" }} />);
  expect(screen.getByRole("heading", { name: labels.cancelled })).toBeTruthy();
});

it("gives a table back, and says so when that fails", async () => {
  const onCancel = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
  render(<TableBooking booking={booking} onCancel={onCancel} />);
  for (const answer of [labels.notCancelled, labels.cancelledText]) {
    press(labels.cancel, "button");
    await act(async () => press(labels.yes, "button"));
    await waitFor(() => expect(screen.getByText(answer)).toBeTruthy());
  }
  // It threw, so nobody knows: the page may not say that the table is still theirs.
  expect(labels.notCancelled).not.toMatch(/still/);
  expect(onCancel).toHaveBeenCalledWith(booking);
  expect(screen.queryByRole("button", { name: labels.change })).toBeNull();
});

it("sends people to the telephone once it is too late to change", () => {
  render(<TableBooking at="2026-10-09T15:30:00+01:00" booking={booking} />);
  expect(screen.getByText(labels.tooLate(3))).toBeTruthy();
  expect(screen.queryByRole("button", { name: labels.change })).toBeNull();
  expect(screen.queryByRole("button", { name: labels.cancel })).toBeNull();
  cleanup();
  render(<TableBooking at="2026-10-09T20:30:00+01:00" booking={booking} />);
  expect(screen.getByRole("heading", { name: labels.over })).toBeTruthy();
});

it("doesn't call a table theirs that was never confirmed, nor lets anybody wait for a day gone by", () => {
  const late = "2026-10-10T17:00:00+01:00";
  render(<TableBooking at={late} booking={{ ...booking, state: "asked" }} />);
  expect(screen.queryByText(labels.over)).toBeNull();
  expect(screen.getByRole("heading", { name: labels.overAsked })).toBeTruthy();
  cleanup();
  const waiting: Booking = { ...booking, kind: "waiting", state: "asked", start: null };
  render(<TableBooking at={late} booking={{ ...waiting, until: undefined }} />);
  expect(screen.getByRole("heading", { name: labels.overAsked })).toBeTruthy();
});

it("asks your book anew for each day, and forgets an answer that comes too late", async () => {
  const answers: ((times: typeof data.times) => void)[] = [];
  const findTimes = vi.fn(
    (_: { people: number; day: string }, __: AbortSignal) =>
      new Promise<typeof data.times>((resolve) => answers.push(resolve)),
  );
  render(<TableBooking findTimes={findTimes} />);
  await waitFor(() => expect(answers).toHaveLength(1));
  press("4");
  await waitFor(() => expect(answers).toHaveLength(2));
  expect(findTimes.mock.calls.map(([wish]) => wish.people)).toEqual([2, 4]);
  expect(findTimes.mock.calls[0]?.[1].aborted).toBe(true);
  await act(async () => answers[1]?.([{ start: "2026-10-09T19:45:00+01:00" }]));
  expect(screen.getByRole("radio", { name: /^19:45/ })).toBeTruthy();
  await act(async () => answers[0]?.([{ start: "2026-10-09T18:15:00+01:00" }]));
  expect(screen.queryByRole("radio", { name: /^18:15/ })).toBeNull();
});

it("says that the times didn't come, and asks once more", async () => {
  const findTimes = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(times);
  render(<TableBooking findTimes={findTimes} />);
  await waitFor(() => expect(screen.getByText(labels.failed)).toBeTruthy());
  await act(async () => press(labels.retry, "button"));
  await waitFor(() => expect(screen.getByRole("radio", { name: /^21:15/ })).toBeTruthy());
});

it("has the telephone in every state", () => {
  for (const props of [{}, { people: 9 }, { times: [] }, { booking }]) {
    render(<TableBooking place={null} {...props} />);
    expect(screen.getAllByRole("link", { name: phone?.label }).length).toBeGreaterThan(0);
    cleanup();
  }
});
