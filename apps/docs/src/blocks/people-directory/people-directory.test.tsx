// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { passTime } from "../../../../../packages/ui/test/pass-time";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { PeopleDirectory, type PeopleDirectoryProps } from "./people-directory";
import * as data from "./people-directory-data";

testSectionContract(PeopleDirectory, {
  level: 2,
  data,
  // Words of other states, of the chart, and of what is computed.
  later: [
    ...Object.values(data.timeLabels).filter((word) => typeof word === "string"),
    // Sorted by, and dialled, but not written.
    ...data.people.map((person) => person.sortAs ?? ""),
  ],
});

const who = (
  id: string,
  name: string,
  more: Partial<data.DirectoryPerson> = {},
): data.DirectoryPerson => ({ id, name, role: "Tools", team: "shop", place: "malmo", ...more });
const some = [
  who("1", "Ada Berg", { email: "ada@example.com", phone: "+46 40 12 ext. 7" }),
  who("2", "Élise Roy", { team: "office", role: "Prices" }),
  who("3", "Åke Ahl"),
  who("4", "Örjan Zed", { place: "tokyo" }),
  who("5", "Zoe Yu"),
  who("6", "山本 さち"),
];
const many = Array.from({ length: 2_000 }, (_, at) =>
  who(`p${at}`, `Person ${String(at).padStart(4, "0")}`),
);

type Answer = Awaited<ReturnType<data.DirectoryLoad>>;
function later() {
  let resolve: (value: Answer) => void = () => {};
  let reject: (error: unknown) => void = () => {};
  const promise = new Promise<Answer>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

const draw = (props: PeopleDirectoryProps = {}) =>
  render(<PeopleDirectory people={some} {...props} />);
const names = () => [...document.querySelectorAll("[data-person]")].map((one) => one.textContent);
const letters = () =>
  screen
    .getAllByRole("heading", { level: 3 })
    .map((heading) => heading.textContent)
    .filter(Boolean);
/** The chart, once it has come along. */
const chartOf = () =>
  vi.waitFor(
    () => {
      const chart = document.querySelector<HTMLElement>("[data-slot=org-chart]");
      if (!chart) throw new Error("no chart yet");
      return chart;
    },
    { timeout: 20_000 },
  );
const type = (text: string) =>
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: text } });
const pick = (name: string, value: string) =>
  fireEvent.change(screen.getByRole("combobox", { name }), { target: { value } });

let page = 0;

/** The link of an app's own router. */
const Own = (props: ComponentProps<"a">) => <a {...props} data-own="" />;

describe("PeopleDirectory", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", `/people-${page++}`);
    window.localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("sorts and letters names as the language does, other scripts apart at the end", () => {
    const view = draw({ locale: "sv-SE" });
    expect(letters()).toEqual(["A", "E", "Z", "Å", "Ö", "Other scripts"].sort(() => 0));
    view.unmount();
    draw({ locale: "en-US" });
    expect(letters()).toEqual(["A", "E", "O", "Z", "Other scripts"]);
    expect(names()).toEqual([
      "Ada Berg",
      "Åke Ahl",
      "Élise Roy",
      "Örjan Zed",
      "Zoe Yu",
      "山本 さち",
    ]);
  });

  it("sorts and letters by sortAs where it is given", () => {
    draw({ people: [who("1", "Ada Zed", { sortAs: "Berg, Ada" }), who("2", "Cy Ahl")] });
    expect(letters()).toEqual(["B", "C"]);
  });

  it("has each letter once, and none that the names don't stand under", () => {
    const people = ["Dahl", "Đặng", "Duke", "Aebi", "Æbel", "Af", "3M desk", "ada"].map(
      (name, at) => who(String(at), name),
    );
    const said = vi.spyOn(console, "error");
    draw({ people });
    expect(letters()).toEqual(["#", "A", "D"]);
    expect(names()).toEqual(["3M desk", "ada", "Æbel", "Aebi", "Af", "Dahl", "Đặng", "Duke"]);
    expect(said).not.toHaveBeenCalled();
  });

  it.each([
    ["da-DK", ["Aagaard", "Zoe", "Østergaard", "Æbelø", "Adams"], ["A", "Z", "Æ", "Ø", "Aa"]],
    ["cs-CZ", ["Charvát", "Hora", "Černý", "Cihla", "Ilek"], ["C", "Č", "H", "Ch", "I"]],
    ["ru-RU", ["Ёлкин", "Йод", "Иванов", "Smith"], ["Е", "И", "Й", "Other scripts"]],
  ])("letters %s as a phone book there does", (locale, given, wanted) => {
    draw({ people: given.map((name, at) => who(String(at), name)), locale });
    expect(letters()).toEqual(wanted);
  });

  it("finds without accents, and by work, team and place", async () => {
    draw();
    type("elise");
    expect(names()).toEqual(["Élise Roy"]);
    type("prices");
    expect(names()).toEqual(["Élise Roy"]);
    type("office");
    expect(names()).toEqual(["Élise Roy"]);
    type("tokyo");
    expect(names()).toEqual(["Örjan Zed"]);
    expect(screen.getByText("1 person")).toBeTruthy();
    type("qqq");
    expect(screen.getByRole("heading", { name: "Nobody found" })).toBeTruthy();
    expect(screen.queryByRole("navigation", { name: "Letters" })).toBeNull();
    await passTime(800);
    expect(document.querySelector("section > [data-slot=announcer]")?.textContent).toBe(
      "Nobody found",
    );
  });

  it("keeps the search, the team and the place in the address, and drops unknown ones", async () => {
    const view = draw();
    type("a");
    pick("Team", "office");
    pick("Place", "malmo");
    await passTime(1_000);
    const asked = new URLSearchParams(window.location.search);
    expect([asked.get("q"), asked.get("team"), asked.get("place")]).toEqual([
      "a",
      "office",
      "malmo",
    ]);
    view.unmount();
    window.history.replaceState(null, "", "?team=gone&place=gone&q=ada");
    draw();
    expect(names()).toEqual(["Ada Berg"]);
  });

  it("writes to an address and dials a number, with its extension", () => {
    draw();
    expect(screen.getByRole("link", { name: "ada@example.com" }).getAttribute("href")).toBe(
      "mailto:ada@example.com",
    );
    expect(screen.getByRole("link", { name: /^\+46/ }).getAttribute("href")).toBe(
      "tel:+464012;ext=7",
    );
    expect(screen.getAllByRole("link", { name: /@|\+/ })).toHaveLength(2);
  });

  it("dials no words, and shows the number and the address to read", () => {
    draw({
      people: [
        who("1", "Ada", { phone: "ask Bo", email: "ada@example.com" }),
        who("2", "Bo", { phone: "+46 40 12 34 56" }),
      ],
    });
    expect(document.querySelectorAll("a[href^='tel:']")).toHaveLength(1);
    expect(screen.getByText("ada@example.com")).toBeTruthy();
    const phone = document.querySelector("a[href^='tel:']");
    expect(phone?.textContent).toMatch(/^\+46\s40/);
  });

  it("draws the links with the app's own", () => {
    draw({
      people: [who("1", "Ada", { href: "/ada" })],
      renderLink: ({ href }) => <Own href={href} />,
    });
    expect(screen.getByRole("link", { name: "Ada" }).hasAttribute("data-own")).toBe(true);
  });

  it("makes no link of an address that runs a script, and keeps the name", () => {
    draw({ people: [who("1", "Ada Berg", { href: " java\nscript:alert(1)" })] });
    expect(screen.queryByRole("link", { name: "Ada Berg" })).toBeNull();
    expect(screen.getByText("Ada Berg")).toBeTruthy();
  });

  it("says who is in today, who is new and where it is night", () => {
    const people = [
      who("1", "Ada Berg", { today: "remote", joined: "2026-04-20", seat: "Desk 4" }),
      who("2", "Bo Ek", { today: "away", joined: "2026-01-01", place: "tokyo" }),
      who("3", "Cy Ahl", { joined: "next week", href: "/cy" }),
    ];
    vi.setSystemTime(new Date("2026-05-04T23:30:00+09:00"));
    draw({ people, now: "2026-05-04T23:30:00+09:00" });
    const cards = screen.getAllByRole("listitem").filter((one) => one.querySelector("h4"));
    expect(cards[0]?.textContent).toContain("Working from home");
    expect(cards[0]?.textContent).toContain("New here");
    expect(cards[0]?.textContent).toContain("Sits at Desk 4");
    expect(cards[0]?.textContent).not.toContain("Night there");
    expect(cards[1]?.textContent).toContain("Away today");
    expect(cards[1]?.textContent).toContain("Night there");
    expect(cards[1]?.textContent).not.toContain("New here");
    expect(cards[2]?.textContent).not.toContain("New here");
    expect(screen.getByRole("link", { name: "Cy Ahl" }).getAttribute("href")).toBe("/cy");
  });

  it("leaves out the time for a zone that nobody knows", () => {
    draw({ people: [who("1", "Ada", { timeZone: "Nowhere/None" })], now: data.now });
    expect(screen.queryByText("Local time of Ada:")).toBeNull();
  });

  it("changes the view, keeps it for this reader, and leaves a given one to the app", async () => {
    const onViewChange = vi.fn();
    const view = draw({ onViewChange });
    fireEvent.click(screen.getByRole("radio", { name: "List" }));
    expect(onViewChange).toHaveBeenCalledWith("list");
    await passTime(500);
    view.unmount();
    draw();
    expect(screen.getByRole("radio", { name: "List" }).getAttribute("aria-checked")).toBe("true");
    cleanup();
    window.localStorage.setItem("glowyx-people-view", "nonsense");
    draw();
    expect(screen.getByRole("radio", { name: "Cards" }).getAttribute("aria-checked")).toBe("true");
    cleanup();
    draw({ view: "cards", onViewChange });
    fireEvent.click(screen.getByRole("radio", { name: "By team" }));
    expect(screen.getByRole("radio", { name: "Cards" }).getAttribute("aria-checked")).toBe("true");
  });

  it("shows the teams with whom people report to", async () => {
    const people = [
      who("1", "Lead"),
      who("2", "Under", { manager: "1", today: "office" }),
      who("3", "Other", { team: "office", manager: "1" }),
    ];
    draw({ people, view: "teams" });
    // The chart comes along by itself. Until then the cards are there.
    expect(names()).toEqual(["Lead", "Other", "Under"]);
    const chart = await chartOf();
    expect(chart.outerHTML).toContain("People by team");
    expect(chart.textContent).toContain("Workshop");
    expect(chart.textContent).toContain("Under");
    expect(chart.textContent).toContain("In the office");
    const lead = within(chart).getByText("Lead").closest("li");
    expect(lead?.textContent).toContain("Under");
    expect(lead?.textContent).not.toContain("Other");
    expect(screen.queryByRole("navigation", { name: "Letters" })).toBeNull();
  });

  it("counts everybody of a team, not only those that a list would draw", async () => {
    draw({ people: many.slice(0, 150), view: "teams" });
    await chartOf();
    expect(screen.getByRole("button", { name: "150 under Workshop" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  });

  it("leaves nobody out of the chart: of an unknown team, or in a circle", async () => {
    const people = [
      who("1", "Ada", { manager: "2" }),
      who("2", "Bo", { manager: "1" }),
      who("3", "Cy", { manager: "3" }),
      who("4", "Di", { team: "gone" }),
      who("5", "Eve", { manager: "1" }),
    ];
    const said = vi.spyOn(console, "warn");
    draw({ people, view: "teams" });
    await chartOf();
    for (const name of ["Ada", "Bo", "Cy", "Di", "Eve"])
      expect(screen.getByText(name)).toBeTruthy();
    expect(screen.getByText("gone")).toBeTruthy();
    expect(said).not.toHaveBeenCalled();
  });

  it("draws a hundred of 2,000, more as asked, and searches all of them", async () => {
    draw({ people: many });
    expect(names()).toHaveLength(100);
    expect(screen.getByText("2,000 people")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Show more" }));
    expect(names()).toHaveLength(200);
    type("1999");
    expect(names()).toEqual(["Person 1999"]);
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  });

  it("moves the focus to the first new one when the button has gone", () => {
    draw({ people: many.slice(0, 101) });
    const more = screen.getByRole("button", { name: "Show more" });
    act(() => more.focus());
    fireEvent.click(more);
    expect(document.activeElement?.textContent).toBe("Person 0100");
  });

  it("goes to a letter, drawing what is not there yet", () => {
    const people = [...many.slice(0, 150), who("z", "Zoe")];
    draw({ people });
    fireEvent.click(screen.getByRole("link", { name: "Z" }));
    expect(names()).toContain("Zoe");
    expect(document.activeElement?.textContent).toBe("Z");
    fireEvent.click(screen.getByRole("link", { name: "P" }));
    expect(document.activeElement?.textContent).toBe("P");
  });

  it("loads page by page, without doubles, and ends when there is no more", async () => {
    const load = vi.fn<data.DirectoryLoad>(async ({ cursor }) =>
      cursor
        ? { people: [who("1", "Ada"), who("2", "Bo")], cursor: null }
        : { people: [who("1", "Ada")], cursor: "next" },
    );
    draw({ people: load });
    await passTime(0);
    expect(names()).toEqual(["Ada"]);
    fireEvent.click(screen.getByRole("button", { name: "Show more" }));
    await passTime(0);
    expect(names()).toEqual(["Ada", "Bo"]);
    expect(load.mock.calls[1]?.[0].cursor).toBe("next");
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  });

  it("says that there are more than those it has loaded", async () => {
    const load: data.DirectoryLoad = async ({ cursor }) =>
      cursor ? { people: [who("2", "Bo")] } : { people: [who("1", "Ada")], cursor: "next" };
    draw({ people: load });
    await passTime(0);
    expect(screen.getByText("1 person so far")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Show more" }));
    await passTime(0);
    expect(screen.getByText("2 people")).toBeTruthy();
  });

  it("keeps the button and the focus when more couldn't be loaded", async () => {
    const load = vi.fn<data.DirectoryLoad>(async ({ cursor }) =>
      cursor ? { people: [who("2", "Bo")] } : { people: [who("1", "Ada")], cursor: "next" },
    );
    draw({ people: load });
    await passTime(0);
    load.mockRejectedValueOnce(new Error("x"));
    const button = screen.getByRole("button", { name: "Show more" });
    act(() => button.focus());
    fireEvent.click(button);
    await passTime(0);
    expect(names()).toEqual(["Ada"]);
    expect(screen.getByRole("button", { name: "Try again" })).toBe(button);
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    expect(document.activeElement).toBe(button);
    await passTime(0);
    expect(names()).toEqual(["Ada", "Bo"]);
    expect(document.activeElement?.textContent).toBe("Bo");
  });

  it("gives up after a while without an answer, and lets people try again", async () => {
    const load = vi.fn<data.DirectoryLoad>(() => new Promise(() => {}));
    draw({ people: load });
    await passTime(31_000);
    expect(screen.getByRole("alert").textContent).toContain("couldn’t be loaded");
    expect(load.mock.calls[0]?.[0].signal.aborted).toBe(true);
    load.mockResolvedValueOnce({ people: [who("1", "Ada")] });
    const button = screen.getByRole("button", { name: "Try again" });
    act(() => button.focus());
    fireEvent.click(button);
    await passTime(0);
    expect(document.activeElement?.textContent).toBe("Ada");
  });

  it("takes an answer without people for none", async () => {
    draw({ people: async () => undefined as never });
    await passTime(0);
    expect(screen.getByRole("alert").textContent).toContain("couldn’t be loaded");
  });

  it("keeps the focus on the page when the focused person goes", () => {
    const people = [who("1", "Ada", { href: "/ada" }), who("2", "Bo")];
    const view = draw({ people });
    act(() => screen.getByRole("link", { name: "Ada" }).focus());
    view.rerender(<PeopleDirectory people={people.slice(1)} />);
    expect(document.activeElement?.textContent).toBe("1 person");
  });

  it("asks only after a pause, and drops the answer to an older question", async () => {
    const first = later();
    const load = vi.fn<data.DirectoryLoad>(() => first.promise);
    draw({ people: load });
    await passTime(0);
    expect(load).toHaveBeenCalledTimes(1);
    load.mockImplementation(async () => ({ people: [who("2", "Bo")] }));
    type("b");
    type("bo");
    await passTime(200);
    expect(load).toHaveBeenCalledTimes(1);
    await passTime(100);
    expect(load).toHaveBeenCalledTimes(2);
    expect(load.mock.calls[0]?.[0].signal.aborted).toBe(true);
    await act(async () => first.resolve({ people: [who("1", "Old")] }));
    expect(names()).toEqual(["Bo"]);
  });

  it("says that it couldn't load, shows nothing of an older question, and tries again", async () => {
    const load = vi.fn<data.DirectoryLoad>(async () => ({ people: [who("1", "Ada")] }));
    draw({ people: load });
    await passTime(0);
    load.mockRejectedValueOnce(new Error("x"));
    type("zz");
    await passTime(400);
    expect(screen.getByRole("alert").textContent).toContain("couldn’t be loaded");
    expect(names()).toEqual([]);
    expect(screen.queryByRole("heading", { name: "Nobody found" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await passTime(0);
    expect(names()).toEqual(["Ada"]);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("goes on by itself as the button comes into view, once for each number", async () => {
    let seen: ((entries: { isIntersecting: boolean }[]) => void) | undefined;
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(tell: typeof seen) {
          seen = tell;
        }
        observe() {}
        disconnect() {}
      },
    );
    draw({ people: many });
    act(() => seen?.([{ isIntersecting: false }]));
    expect(names()).toHaveLength(100);
    act(() => seen?.([{ isIntersecting: true }, { isIntersecting: true }]));
    expect(names()).toHaveLength(200);
  });

  it("keeps the app's own handlers and ref", () => {
    const ref = vi.fn();
    const onFocus = vi.fn();
    const onKeyDown = vi.fn();
    draw({
      ...({ ref, onFocus, onKeyDown } as PeopleDirectoryProps),
      "aria-label": "Mine",
      "aria-labelledby": undefined,
    });
    const root = screen.getByRole("region", { name: "Mine" });
    act(() => screen.getByRole("searchbox").focus());
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "a" });
    expect(onFocus).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalled();
    expect(ref).toHaveBeenCalledWith(root);
  });
});
