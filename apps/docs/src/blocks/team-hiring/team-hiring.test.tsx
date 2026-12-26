// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { TeamHiring } from "./team-hiring";
import * as data from "./team-hiring-data";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const until = (closes: string) => ({ role: "Sailmaker", href: "#sailmaker", closes });

// A zone looks like a word, and is none.
const { timeZone: _, ...words } = data;

testSectionContract(TeamHiring, {
  looks: [
    { places: [] },
    { places: [{ ...until("2099-03-31"), about: "Full time", beside: "nobody" }] },
    { people: data.people.slice(0, 3) },
  ],
  optional: { description: null, facts: [], all: null },
  data: words,
  later: [
    data.labels.none,
    data.note?.label ?? "",
    data.labels.until,
    ...Object.values(data.labels.count),
  ],
});

it("has the people and the free places in two lists with a name each", () => {
  render(<TeamHiring />);
  for (const [name, count] of [
    ["Who is here", 11],
    ["Free places", 2],
  ] as const) {
    const heading = screen.getByRole("heading", { level: 3, name });
    const list = heading.nextElementSibling as HTMLElement;
    expect(within(list).getAllByRole("listitem")).toHaveLength(count);
  }
  expect(screen.getByRole("link", { name: "Gardener, free place" }).getAttribute("href")).toBe(
    "#gardener",
  );
  expect(screen.getByText("2 free places")).toBeDefined();
});

it("names no empty list", () => {
  render(<TeamHiring people={[]} />);
  expect(screen.queryByRole("heading", { name: "Who is here" })).toBeNull();
  expect(screen.getAllByRole("list")).toHaveLength(1);
});

it("puts a chair behind the colleague it names, and last without one", () => {
  const { container } = render(
    <TeamHiring
      people={data.people.slice(0, 3)}
      places={[
        { role: "First", href: "#1", beside: "maud" },
        { role: "Last", href: "#2" },
        { role: "Second", href: "#3", beside: "nele" },
      ]}
    />,
  );
  const inOrder = [...container.querySelectorAll<HTMLElement>("li")]
    .sort(
      (a, b) =>
        Number(a.style.getPropertyValue("--order")) - Number(b.style.getPropertyValue("--order")),
    )
    .map((item) => item.textContent?.match(/Maud|Nele|Kofi|First|Second|Last/)?.[0]);
  expect(inOrder).toEqual(["Maud", "First", "Nele", "Second", "Kofi", "Last"]);
});

it("takes a place away when its last day is over, where you are", async () => {
  // Still the 31st in Lisbon, and past midnight in Brussels.
  vi.useFakeTimers({ now: new Date("2027-03-31T21:59:30Z") });
  render(<TeamHiring places={[until("2027-03-31")]} />);
  expect(screen.getByText("1 free place")).toBeDefined();
  expect(screen.getByText("Until March 31")).toBeDefined();
  await act(() => vi.advanceTimersByTimeAsync(31_000));
  expect(screen.queryByRole("link", { name: /Sailmaker/ })).toBeNull();
  expect(screen.queryByRole("heading", { name: "Free places" })).toBeNull();
  expect(screen.getByText(/No free places just now/).textContent).toBe(
    "No free places just now. Leave us a note",
  );
});

it("leaves a closed place out of the server's HTML when it is told the time", () => {
  const places = [until("2027-03-31"), { role: "Joiner", href: "#joiner" }];
  const html = (now?: string) =>
    renderToString(<TeamHiring places={places} {...(now && { now })} />);
  expect(html("2027-03-31T12:00:00Z")).toContain("Sailmaker");
  expect(html("2027-04-01T12:00:00Z")).not.toContain("Sailmaker");
  expect(html("2027-04-01T12:00:00Z")).toContain("Joiner");
  // Without it nobody knows the day before the browser does.
  expect(html()).toContain("Sailmaker");
});

it("shows no place that leads nowhere", () => {
  render(<TeamHiring places={[{ role: "Sailmaker", href: "" }]} note={null} />);
  expect(screen.queryByText("Sailmaker")).toBeNull();
  expect(screen.getByText("No free places just now.")).toBeDefined();
});

it("counts in the forms of its language", () => {
  const count = { one: "{count} місце", few: "{count} місця", many: "{count} місць" };
  for (const [places, said] of [
    [1, "1 місце"],
    [3, "3 місця"],
    [5, "5 місць"],
  ] as const) {
    render(
      <TeamHiring
        locale="uk"
        labels={{ count }}
        places={Array.from({ length: places }, (_, n) => ({ role: `R${n}`, href: "#r" }))}
      />,
    );
    expect(screen.getByText(said)).toBeDefined();
    cleanup();
  }
});
