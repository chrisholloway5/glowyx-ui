// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  testSectionContract,
  textsIn,
  wordsOf,
} from "../../../../../packages/ui/test/section-contract";
import { OrderTracking } from "./order-tracking";
import type { TrackedOrder, TrackedParcel } from "./order-tracking-data";
import * as data from "./order-tracking-data";
import { wholeOrder } from "./order-tracking-sample";

const { labels, order } = data;
const [first, second] = order?.parcels ?? [];
if (!order || !first || !second) throw new Error("The samples have changed.");

let page = 0;
beforeEach(() => {
  page += 1;
  history.replaceState(null, "", `/tracking-${page}`);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const one = (parcel: Partial<TrackedParcel>, more: Partial<TrackedOrder> = {}): TrackedOrder => ({
  ...order,
  ...more,
  parcels: [{ ...second, window: undefined, ...parcel }],
});

testSectionContract(OrderTracking, {
  level: 1,
  looks: [{ order: null }, { order: wholeOrder }, { order: one({ state: "lost" }) }],
  optional: { problems: [], description: "" },
  data,
  later: [
    ...textsIn([data.text, data.timeZone]),
    // The other parcel's, and what is folded.
    ...textsIn(order.parcels),
  ],
});

const show = (props: Parameters<typeof OrderTracking>[0] = {}) =>
  wordsOf(render(<OrderTracking {...props} />).container);
const title = () => screen.getByRole("heading", { level: 1 }).textContent;
const way = () =>
  Array.from(
    document.querySelectorAll("[data-slot=delivery-tracker-steps] li"),
    ({ textContent }) => textContent,
  );

it("begins with the day and the hours, and says of when that is", () => {
  const words = show();
  expect(title()).toBe("Arrives today, 13:00 to 15:00");
  expect(words).toContain("As of 13 January at 13:02");
  expect(words).toContain(labels.clocks);
});

it("shows no name, no street and no goods to somebody who has only the link", () => {
  const words = show();
  expect(words).toContain("Wien");
  expect(words).toContain(labels.hidden);
  expect(words).not.toMatch(/Ida|Berg|Quittengasse|Tomas|number 14|Reading lamp/);
  cleanup();
  // Not even when a server sends more than it should.
  const more = show({ order: { ...wholeOrder, isKnown: false }, parcel: "1" });
  expect(more).not.toMatch(/Ida|Berg|Quittengasse|Tomas|number 14|Everyday bowl/);
});

it("says that it is late, with the new day, before anybody works it out", () => {
  const words = show({ order: one({ arrives: "2026-01-15", promised: "2026-01-12" }) });
  expect(title()).toBe("It is late: now it arrives Thursday, 15 January");
  expect(words).toContain("It was promised for Monday, 12 January. We are sorry.");
  cleanup();
  // A day that has gone by, and nobody has said another one.
  show({ order: one({ state: "shipped", arrives: "2026-01-12" }) });
  expect(title()).toBe(labels.lateUnknown);
});

it("shows the parcel first that something has to be done about", async () => {
  const user = userEvent.setup();
  const lost: TrackedOrder = {
    ...order,
    parcels: [
      second,
      {
        ...first,
        id: "gone",
        state: "lost",
        next: {
          actions: [
            { label: "Send it again", href: "/again" },
            { label: "Money back", href: "/money" },
          ],
        },
      },
    ],
  };
  const words = show({ order: lost });
  expect(title()).toBe(labels.titles.lost);
  expect(words).toContain(labels.next.lost);
  expect(screen.getByRole("link", { name: "Send it again" })).toBeTruthy();
  // No step after it that would never come.
  expect(way().at(-1)).toContain("Lost");
  const parcels = screen.getByRole("group", { name: labels.parcels });
  const [other] = within(parcels).getAllByRole("button");
  expect(other?.getAttribute("aria-pressed")).toBe("false");
  await user.click(other as HTMLElement);
  expect(title()).toBe("Arrives today, 13:00 to 15:00");
  expect(location.search).toBe("?parcel=2");
  expect(screen.queryByRole("link", { name: "Send it again" })).toBeNull();
});

it("opens the parcel that the address names, and none that isn't there", async () => {
  history.replaceState(null, "", `${location.pathname}?parcel=1`);
  show();
  await waitFor(() => expect(title()).toBe("Delivered Monday, 12 January"));
  cleanup();
  history.replaceState(null, "", `${location.pathname}?parcel=77`);
  show();
  expect(title()).toBe("Arrives today, 13:00 to 15:00");
});

it("says for each state what it means and where in its way that is", () => {
  const cases = [
    ["announced", labels.titles.announced, "Announced"],
    ["customs", labels.titles.customs, "At customs"],
    ["delivery-failed", labels.titles["delivery-failed"], "Nobody was there"],
    ["returned", labels.titles.returned, "Sent back"],
  ] as const;
  for (const [state, name, step] of cases) {
    const words = show({ order: one({ state, arrives: undefined }) });
    expect(title(), state).toBe(name);
    expect(words, state).toContain(labels.next[state]);
    expect(way().join("|"), state).toContain(step);
    cleanup();
  }
});

it("shows where to collect it, and the code only to the one whose it is", () => {
  const parcel = {
    state: "ready-for-pickup",
    arrives: undefined,
    pickup: {
      name: "Paper shop Eder",
      address: { line1: "Neubaugasse 12", postalCode: "1070", city: "Wien", country: "AT" },
      until: "2026-01-21",
      hours: "Mon to Sat 7:00 to 19:00",
    },
    whole: { code: "772914" },
  } as const;
  const words = show({ order: one(parcel) });
  expect(title()).toBe("Ready to collect until Wednesday, 21 January");
  expect(words).toContain("Paper shop Eder");
  expect(words).not.toMatch(/772914|7 7 2 9 1 4/);
  cleanup();
  expect(show({ order: one(parcel, { isKnown: true }) })).toContain("7 7 2 9 1 4");
});

it("finds an order by its number and email, and never says which of the two is wrong", async () => {
  const user = userEvent.setup();
  const onFind = vi.fn(async ({ email }: { email: string }) =>
    email === "ida@example.com" ? { order: wholeOrder } : { error: "" },
  );
  show({ order: null, onFind });
  expect(title()).toBe(data.text.title);
  await user.click(screen.getByRole("button", { name: labels.find }));
  expect(await screen.findByText(labels.missingNumber)).toBeTruthy();
  expect(screen.getByText(labels.missingEmail)).toBeTruthy();
  expect(onFind).not.toHaveBeenCalled();
  await user.type(screen.getByRole("textbox", { name: labels.number }), " 5306 ");
  const email = screen.getByRole("textbox", { name: labels.email });
  await user.type(email, "ida@example.org{Enter}");
  expect(await screen.findByText(labels.notFound("5306"))).toBeTruthy();
  await user.clear(email);
  await user.type(email, "ida@example.com{Enter}");
  const heading = await screen.findByRole("heading", { name: /^Arrives today/ });
  expect(onFind).toHaveBeenLastCalledWith({ number: "5306", email: "ida@example.com" });
  expect(document.activeElement).toBe(heading);
  expect(wordsOf(document.body)).toContain("Reading lamp");
});

it("keeps what was typed when the server doesn't answer", async () => {
  const user = userEvent.setup();
  vi.spyOn(console, "error").mockImplementation(() => {});
  show({ order: null, onFind: async () => Promise.reject(new Error("offline")) });
  await user.type(screen.getByRole("textbox", { name: labels.number }), "5306");
  await user.type(screen.getByRole("textbox", { name: labels.email }), "ida@example.com{Enter}");
  expect(await screen.findByText(labels.failed)).toBeTruthy();
  expect(screen.getByRole<HTMLInputElement>("textbox", { name: labels.number }).value).toBe("5306");
});

it("shows all of it to somebody with the link who knows the email", async () => {
  const user = userEvent.setup();
  const onFind = vi.fn(async () => ({ order: wholeOrder }));
  show({ onFind });
  await user.click(screen.getByRole("button", { name: labels.isYours }));
  const email = screen.getByRole("textbox", { name: labels.email });
  expect(document.activeElement).toBe(email);
  expect(screen.queryByRole("textbox", { name: labels.number })).toBeNull();
  await user.type(email, "ida@example.com{Enter}");
  expect(await screen.findByText("Reading lamp")).toBeTruthy();
  expect(wordsOf(document.body)).toContain("Quittengasse 14/6");
  expect(onFind).toHaveBeenCalledWith({ number: "5306", email: "ida@example.com" });
  expect(screen.queryByRole("button", { name: labels.isYours })).toBeNull();
});

const hide = (state: "hidden" | "visible") => {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
  vi.spyOn(document, "hidden", "get").mockReturnValue(state === "hidden");
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
};

it("asks again each minute while it is out, and rests while nobody looks", async () => {
  vi.useFakeTimers();
  const onRefresh = vi.fn(async (known: TrackedOrder) => known);
  show({ onRefresh });
  await act(() => vi.advanceTimersByTimeAsync(121_000));
  expect(onRefresh).toHaveBeenCalledTimes(2);
  hide("hidden");
  await act(() => vi.advanceTimersByTimeAsync(600_000));
  expect(onRefresh).toHaveBeenCalledTimes(2);
  hide("visible");
  await act(() => vi.advanceTimersByTimeAsync(61_000));
  expect(onRefresh.mock.calls.length).toBeGreaterThan(2);
});

it("doesn't ask at all for one that isn't out", async () => {
  vi.useFakeTimers();
  const onRefresh = vi.fn(async (known: TrackedOrder) => known);
  show({ order: one({ state: "shipped", arrives: "2026-01-15" }), onRefresh });
  await act(() => vi.advanceTimersByTimeAsync(300_000));
  expect(onRefresh).not.toHaveBeenCalled();
});

it("says what is new once, and keeps the old state with its time when nobody answers", async () => {
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => {});
  const came = one({ state: "delivered" }, { asOf: "2026-01-13T14:11:00+01:00" });
  const onRefresh = vi
    .fn<(order: TrackedOrder) => Promise<TrackedOrder>>()
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValue(came);
  show({ order: one({}), onRefresh });
  await act(() => vi.advanceTimersByTimeAsync(61_000));
  expect(title()).toBe("Arrives today");
  expect(wordsOf(document.body)).toContain("13:02");
  await act(() => vi.advanceTimersByTimeAsync(61_000));
  expect(title()).toBe("Delivered today");
  expect(wordsOf(document.body)).toContain("14:11");
  await act(() => vi.advanceTimersByTimeAsync(600));
  expect(document.querySelector("[data-slot=announcer]")?.textContent).toBe("Delivered today");
  await act(() => vi.advanceTimersByTimeAsync(300_000));
  expect(onRefresh).toHaveBeenCalledTimes(2);
});

it("stays with the parcel that somebody waits for once it has come", async () => {
  vi.useFakeTimers();
  const onRefresh = vi.fn(async (known: TrackedOrder) => ({
    ...known,
    parcels: known.parcels.map((parcel) => ({ ...parcel, state: "delivered" as const })),
  }));
  show({ onRefresh });
  expect(title()).toBe("Arrives today, 13:00 to 15:00");
  await act(() => vi.advanceTimersByTimeAsync(61_000));
  expect(title()).toBe("Delivered today");
  expect(screen.getByRole("button", { pressed: true }).textContent).toContain("Parcel 2 of 2");
});

it("begins with the parcel that came last when all of them have come", () => {
  show({
    order: {
      ...order,
      parcels: order.parcels.map((parcel) => ({ ...parcel, state: "delivered" })),
    },
  });
  expect(title()).toBe("Delivered today");
});

it("keeps what the email has opened when an older answer comes after it", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  let answer = (_: TrackedOrder) => {};
  const onRefresh = vi.fn(() => new Promise<TrackedOrder>((resolve) => (answer = resolve)));
  show({ onRefresh, onFind: async () => ({ order: wholeOrder }) });
  await act(() => vi.advanceTimersByTimeAsync(61_000));
  expect(onRefresh).toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: labels.isYours }));
  await user.type(screen.getByRole("textbox", { name: labels.email }), "ida@example.com{Enter}");
  expect(await screen.findByText("Reading lamp")).toBeTruthy();
  await act(async () => answer(order));
  expect(screen.getByText("Reading lamp")).toBeTruthy();
});

it("promises no hours that are over", () => {
  show({ order: { ...order, asOf: "2026-01-13T15:40:00+01:00" } });
  expect(title()).toBe("Arrives today");
});

it("says the day on which it came, and not the first on which it might have", () => {
  show({
    order: one({
      state: "delivered",
      arrives: ["2026-01-09", "2026-01-14"],
      events: [{ at: "2026-01-12T10:42:00+01:00", label: "Delivered" }],
    }),
  });
  expect(title()).toBe("Delivered Monday, 12 January");
});

it("says of an order without a parcel that none has left, and doesn't ask for its number again", async () => {
  const user = userEvent.setup();
  show({ order: null, onFind: async () => ({ order: { ...order, parcels: [] } }) });
  await user.type(screen.getByRole("textbox", { name: labels.number }), "5306");
  await user.type(screen.getByRole("textbox", { name: labels.email }), "ida@example.com{Enter}");
  const heading = await screen.findByRole("heading", { name: labels.noParcels });
  expect(document.activeElement).toBe(heading);
  expect(wordsOf(document.body)).toContain("Order 5306");
  expect(screen.queryByRole("textbox")).toBeNull();
});

it("asks nobody for an email that nothing looks up", () => {
  const words = show({ order: one({}) });
  expect(words).toContain(labels.hidden);
  expect(screen.queryByRole("button", { name: labels.isYours })).toBeNull();
  cleanup();
  show({ order: one({}), onFind: async () => ({ error: "" }) });
  expect(screen.getByRole("button", { name: labels.isYours })).toBeTruthy();
});

it("names two things alike that are in one parcel, and two ways that lead to one page", () => {
  const complain = vi.spyOn(console, "error").mockImplementation(() => {});
  const bowl = { name: "Everyday bowl", quantity: 1 };
  show({
    order: one(
      {
        whole: { contents: [bowl, bowl] },
        next: { actions: ["Send it again", "Money back"].map((label) => ({ label, href: "/x" })) },
      },
      { isKnown: true },
    ),
    problems: ["Broken", "Missing"].map((label) => ({ label, href: "/help" })),
  });
  expect(screen.getAllByText("Everyday bowl")).toHaveLength(2);
  expect(complain).not.toHaveBeenCalled();
});

it("leads to help with the number of this order", () => {
  show();
  expect(screen.getByRole("link", { name: /isn't here/ }).getAttribute("href")).toBe(
    "/orders/5306/problem?what=missing",
  );
});
