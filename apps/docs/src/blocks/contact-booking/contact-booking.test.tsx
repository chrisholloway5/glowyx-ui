// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { installObserverMocks } from "../../../../../packages/ui/test/observers";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { ContactBooking, type ContactBookingProps } from "./contact-booking";
import * as data from "./contact-booking-data";
import { ContactBookingForm, type ContactBookingFormProps } from "./contact-booking-form";

const { labels, ways } = data;
const zone = process.env.TZ;

/** A window with room for a month, unless a test says otherwise. */
const setWindow = (isWide: boolean) => {
  window.matchMedia = (query) =>
    Object.defineProperty(matchMedia(query), "matches", {
      value: isWide && query.includes("min-width"),
    });
};

let matchMedia: typeof window.matchMedia;
beforeAll(() => {
  installObserverMocks();
  matchMedia = window.matchMedia;
});
beforeEach(() => {
  setWindow(true);
  process.env.TZ = "America/New_York";
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-11T12:00:00Z") });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  if (zone === undefined) delete process.env.TZ;
  else process.env.TZ = zone;
});

// The name of a zone looks like a word, and is none.
const { home, ...words } = data;

/** At your place, and with the time: without them the days come once the browser says when and where it is. */
function InGhent(props: ContactBookingProps) {
  process.env.TZ = home.timeZone;
  return <ContactBooking now="2027-01-11T12:00:00Z" {...props} />;
}

testSectionContract(InGhent, {
  looks: [{ times: ["2027-01-12T15:00:00Z"] }, { times: [] }, { tone: "inverse" }],
  optional: { description: null, host: null, facts: [], other: null },
  data: words,
  // Asked beside the form. The tests below look for them.
  later: ways.map(({ label }) => label),
});

/** Tuesday, January 12, at 9:30, 10:00 and 10:30 in the morning in New York, and Wednesday at 10. */
const times = [
  "2027-01-12T14:30:00Z",
  "2027-01-12T15:00:00Z",
  "2027-01-12T15:30:00Z",
  "2027-01-13T15:00:00Z",
];

const show = (props: Partial<ContactBookingFormProps> = {}) => {
  const book = vi.fn<NonNullable<ContactBookingFormProps["book"]>>(async () => undefined);
  render(<ContactBookingForm times={times} host="Maud Everlant" book={book} {...props} />);
  return { book, user: userEvent.setup() };
};
type User = ReturnType<typeof userEvent.setup>;

/** The browser writes "10:00 AM" with a space of its own. */
const at = (time: string) => new RegExp(`^${time.replace(" ", "\\s")}$`);
const press = (user: User, name: string) => user.click(screen.getByRole("button", { name }));
const field = (name: string) => screen.getByLabelText(name) as HTMLInputElement;
const choose = async (user: User, name: string) => {
  await user.click(await screen.findByRole("radio", { name: at(name) }));
  await press(user, "Next");
};
const fill = async (user: User) => {
  await user.type(field("Name"), "Pim Aldercott");
  await user.type(field("Email address"), "pim@home.example");
};

it("asks for a time first, and then who comes", async () => {
  const { book, user } = show();
  await user.click(await screen.findByRole("radio", { name: at("10:00 AM") }));
  // A marked time is no answer yet: whoever walks through them with the arrow keys marks each.
  expect(screen.queryByRole("form")).toBeNull();
  await press(user, "Next");
  const heading = screen.getByRole("heading", { level: 3, name: /^Tuesday, January 12, 10:00/ });
  expect(document.activeElement).toBe(heading);
  expect(screen.getByRole("form", { name: labels.form })).toBeDefined();
  expect(screen.getByText(labels.notYet)).toBeDefined();
  await fill(user);
  await press(user, labels.book);
  expect(await screen.findByRole("heading", { level: 3, name: labels.booked })).toBeDefined();
  expect(screen.getByText(labels.next("pim@home.example"))).toBeDefined();
  expect(book.mock.calls.map(([booking]) => booking)).toEqual([
    {
      start: "2027-01-12T15:00:00Z",
      end: "2027-01-12T15:30:00.000Z",
      timeZone: "America/New_York",
      way: "video",
      name: "Pim Aldercott",
      email: "pim@home.example",
      phone: undefined,
      message: "",
    },
  ]);
});

it("says that nothing is booked while the sample stands in for your app", async () => {
  const { user } = show({ book: undefined });
  await choose(user, "10:00 AM");
  await fill(user);
  await press(user, labels.book);
  expect(
    await screen.findByRole(
      "heading",
      { name: "Nothing is booked. This is a sample" },
      { timeout: 3000 },
    ),
  ).toBeDefined();
  expect(screen.queryByText(labels.booked)).toBeNull();
});

it("writes the visitor's time and yours", async () => {
  const { user } = show();
  await choose(user, "10:00 AM");
  expect(screen.getByText(/^New York time \(GMT.5\), 4:00 PM in Ghent$/)).toBeDefined();
  await fill(user);
  await press(user, labels.book);
  await screen.findByText(labels.booked);
  expect(screen.getByText(/^New York time \(GMT.5\), 4:00 PM in Ghent$/)).toBeDefined();
});

it("writes the weekday too where it is another one for you, and no second time where it is the same", async () => {
  process.env.TZ = "Asia/Tokyo";
  const { user } = show({
    times: times.slice(1),
    home: { timeZone: "America/New_York", place: "New York" },
  });
  await user.click(await screen.findByRole("radio", { name: at("12:00 AM") }));
  await press(user, "Next");
  expect(screen.getByText("Tokyo time (GMT+9), Tuesday 10:00 AM in New York")).toBeDefined();
  cleanup();
  process.env.TZ = "Europe/Paris";
  show();
  await choose(user, "4:00 PM");
  expect(screen.getByText("Paris time (GMT+1)")).toBeDefined();
});

it("leads back to the times with the chosen one marked, and keeps what was written", async () => {
  const { user } = show();
  await choose(user, "10:00 AM");
  await fill(user);
  await press(user, labels.back);
  expect(screen.queryByRole("form")).toBeNull();
  const chosen = screen.getByRole("radio", { name: at("10:00 AM") });
  expect(chosen.getAttribute("aria-checked")).toBe("true");
  expect(document.activeElement).toBe(chosen);
  await choose(user, "10:30 AM");
  expect(screen.getByRole("heading", { name: /10:30/ })).toBeDefined();
  expect(field("Name").value).toBe("Pim Aldercott");
});

it("offers what is free close by when somebody was faster, and keeps what was written", async () => {
  const { book, user } = show();
  book.mockResolvedValueOnce({ taken: true });
  await choose(user, "10:00 AM");
  await fill(user);
  await press(user, labels.book);
  const said = await screen.findByText(labels.taken("10:00 AM"));
  await waitFor(() => expect(document.activeElement).toBe(said));
  const list = screen.getByText(labels.near).nextElementSibling as HTMLElement;
  expect(
    within(list)
      .getAllByRole("button")
      .map((one) => one.textContent?.replace(/\s/g, " ")),
  ).toEqual([
    "Tue, Jan 12, 9:30–10:00 AM",
    "Tue, Jan 12, 10:30–11:00 AM",
    "Wed, Jan 13, 10:00–10:30 AM",
  ]);
  await user.click(within(list).getByRole("button", { name: /11:00/ }));
  expect(document.activeElement).toBe(screen.getByRole("heading", { name: /10:30/ }));
  expect(screen.queryByText(labels.near)).toBeNull();
  expect(field("Email address").value).toBe("pim@home.example");
  await press(user, labels.book);
  await screen.findByText(labels.booked);
  expect(book.mock.calls[1]?.[0].start).toBe("2027-01-12T15:30:00Z");
});

it("doesn't offer a time again that your app has refused", async () => {
  const { book, user } = show();
  book.mockResolvedValueOnce({ taken: true });
  await choose(user, "10:00 AM");
  await fill(user);
  await press(user, labels.book);
  await screen.findByText(labels.near);
  await press(user, labels.back);
  expect(screen.getByRole("radio", { name: at("10:30 AM") })).toBeDefined();
  expect(screen.queryByRole("radio", { name: at("10:00 AM") })).toBeNull();
});

it("says that nothing is booked when no answer comes, and can be tried again", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { book, user } = show();
  book.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  await choose(user, "10:00 AM");
  await fill(user);
  await press(user, labels.book);
  expect(await screen.findByText(labels.failed)).toBeDefined();
  expect(screen.queryByText(labels.booked)).toBeNull();
  await press(user, labels.book);
  expect(await screen.findByText(labels.booked)).toBeDefined();
});

it("shows at its field what your app refuses", async () => {
  const { book, user } = show();
  book.mockResolvedValueOnce({ errors: { email: "We can't write to this address." } });
  await choose(user, "10:00 AM");
  await fill(user);
  await press(user, labels.book);
  expect((await screen.findAllByText("We can't write to this address.")).length).toBeGreaterThan(0);
  expect(field("Email address").getAttribute("aria-invalid")).toBe("true");
});

it("asks for a number only where you call", async () => {
  const { book, user } = show();
  await choose(user, "10:00 AM");
  expect(screen.queryByLabelText("Phone number")).toBeNull();
  await user.click(screen.getByRole("radio", { name: "By phone, and you call me" }));
  await fill(user);
  await press(user, labels.book);
  expect((await screen.findAllByText("Enter the number that we should call.")).length).toBe(1);
  expect(book).not.toHaveBeenCalled();
  await user.type(field("Phone number"), "+1 212 555 0142");
  await press(user, labels.book);
  await screen.findByText(labels.booked);
  expect(book.mock.calls[0]?.[0]).toMatchObject({ way: "phone", phone: "+1 212 555 0142" });
  cleanup();
  // With one way there is nothing to ask.
  show({ ways: ways.slice(0, 1) });
  await choose(user, "10:00 AM");
  expect(screen.queryByText(labels.way)).toBeNull();
});

it("links to where the talk can be moved once your app gives an address for it", async () => {
  const { book, user } = show();
  book.mockResolvedValueOnce({ href: "/talks/7" });
  await choose(user, "10:00 AM");
  await fill(user);
  await press(user, labels.book);
  const link = await screen.findByRole("link", { name: labels.manage });
  expect(link.getAttribute("href")).toBe("/talks/7");
});

it("has a week in place of the month where there is no room, with words of yours too", async () => {
  setWindow(false);
  const picker = { ...labels.picker, previousDays: "Zurück", nextDays: "Weiter" };
  const { user } = show({ labels: { picker } });
  expect(await screen.findByRole("button", { name: "Weiter" })).toBeDefined();
  expect(screen.getByRole("button", { name: "Zurück" })).toBeDefined();
  expect(screen.queryByRole("button", { name: "Next month" })).toBeNull();
  await choose(user, "10:30 AM");
  expect(screen.getByRole("heading", { name: /10:30/ })).toBeDefined();
});

it("names the first free day where the next weeks have none", async () => {
  show({ times: ["2027-03-10T15:00:00Z"] });
  expect(await screen.findByText(/^Nothing is free before Wednesday, March 10/)).toBeDefined();
  expect(screen.getByRole("radio", { name: at("10:00 AM") })).toBeDefined();
});

it("takes a form of your own", () => {
  render(<ContactBooking form={<form aria-label="Mine" />} />);
  expect(screen.getByRole("form", { name: "Mine" })).toBeDefined();
  expect(screen.queryByText(labels.zone)).toBeNull();
});
