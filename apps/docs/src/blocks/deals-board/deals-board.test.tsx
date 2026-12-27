// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { passTime } from "../../../../../packages/ui/test/pass-time";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { DealsBoard, type DealsBoardProps } from "./deals-board";
import * as data from "./deals-board-data";

testSectionContract(DealsBoard, {
  level: 2,
  data,
  // What stands in menus, in the question at a card and in other states.
  later: [...Object.values(data.boardLabels).filter((word) => typeof word === "string")],
});

const deal = (id: string, company: string, more: Partial<data.Deal> = {}): data.Deal => ({
  id,
  company,
  owner: "Ada",
  amount: 100,
  stage: "lead",
  lastContact: "2026-05-01",
  ...more,
});
const some = [
  deal("1", "Alpha", { amount: 10.1, next: { what: "Call", day: "2026-05-09" } }),
  deal("2", "Beta", { amount: 20.2, next: { what: "Visit", day: "2026-05-05" } }),
  deal("3", "Gamma", { amount: 30, stage: "offer", owner: "Bo" }),
];

type Answer = Awaited<ReturnType<data.DealActions["move"]>>;
function later() {
  let resolve: (value: Answer) => void = () => {};
  const promise = new Promise<Answer>((yes) => {
    resolve = yes;
  });
  return { promise, resolve };
}
const actions = () => ({
  move: vi.fn<data.DealActions["move"]>(async () => ({ ok: true })),
  close: vi.fn<data.DealActions["close"]>(async () => ({ ok: true })),
});

let page = 0;
const column = (name: string) => screen.getByRole("group", { name });
const companies = (name: string) =>
  [...column(name).querySelectorAll("li [data-slot=kanban-card] bdi[data-deal]")].map(
    (one) => one.textContent,
  );
/** Chooses an entry of a deal's menu, as somebody with a keyboard does. */
const choose = async (company: string, entry: string) => {
  const trigger = screen.getByRole("button", { name: `Actions for ${company}` });
  act(() => trigger.focus());
  fireEvent.click(trigger);
  await passTime(50);
  fireEvent.click(screen.getByRole("menuitem", { name: entry }));
  await passTime(200);
};
const ask = () => document.querySelector("[data-slot=deals-board-ask]") as HTMLElement;
const answer = (value: string) => {
  const field = ask().querySelector("input, textarea") as HTMLElement;
  fireEvent.change(field, { target: { value } });
  fireEvent.click(within(ask()).getByRole("button", { name: "Save" }));
};
/** The same from the menu of the card's handle, which belongs to the board. */
const chooseAtHandle = async (company: string, entry: string) => {
  fireEvent.click(screen.getByRole("button", { name: `Move ${company}` }));
  await passTime(50);
  fireEvent.click(screen.getByRole("menuitem", { name: entry }));
  await passTime(200);
};
const said = () =>
  [...document.querySelectorAll("[data-slot=announcer]")].map((one) => one.textContent).join("");
const menuOf = (company: string) => screen.getByRole("button", { name: `Actions for ${company}` });

/** The link of an app's own router. */
const Own = (props: ComponentProps<"a">) => <a {...props} data-own="" />;

describe("DealsBoard", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", `/deals-${page++}`);
    vi.useFakeTimers();
    vi.setSystemTime(new Date(data.now));
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  const draw = (props: DealsBoardProps = {}) => {
    const server = actions();
    const view = render(<DealsBoard deals={some} actions={server} {...props} />);
    return {
      ...view,
      server,
      again: (more: DealsBoardProps) =>
        view.rerender(<DealsBoard deals={some} actions={server} {...props} {...more} />),
    };
  };

  it("counts and sums each stage, and lists by the next step's day", () => {
    draw();
    expect(companies("First talk")).toEqual(["Beta", "Alpha"]);
    const described = column("First talk").getAttribute("aria-describedby") ?? "";
    expect(document.getElementById(described)?.textContent).toBe("2 deals · €30.30");
    expect(column("Agreed").textContent).toContain("0 deals · €0");
    expect(column("Agreed").textContent).toContain("No deals");
  });

  it("expects amount times chance to the cent, and opens it as a list", () => {
    draw({ deals: [deal("1", "Alpha", { amount: 10.1, chance: 0.33 }), ...some.slice(2)] });
    // 3.333 is 3.33, and 30 × 40 % is 12.
    const sum = screen.getByRole("button", { name: "Expected €15.33" });
    expect(sum.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(sum);
    expect(sum.getAttribute("aria-expanded")).toBe("true");
    const list = document.getElementById(sum.getAttribute("aria-controls") ?? "");
    expect(list?.hidden).toBe(false);
    expect(list?.textContent).toContain("€10.10 × 33% = €3.33");
    expect(list?.textContent).toContain("€30 × 40% = €12");
    fireEvent.click(sum);
    expect(list?.hidden).toBe(true);
  });

  it("converts other currencies with the rate's day, and keeps apart what has no rate", () => {
    draw({
      deals: [
        deal("1", "Alpha", { amount: 100, currency: "USD" }),
        deal("2", "Beta", { amount: 50, currency: "GBP" }),
      ],
      rates: { day: "2026-05-01", values: { USD: 0.9 } },
    });
    expect(column("First talk").textContent).toContain("€90");
    expect(column("First talk").textContent).toContain("+ £50 not converted");
    const sum = screen.getByRole("button", { name: /^Expected €9 / });
    fireEvent.click(sum);
    const text = document.getElementById(sum.getAttribute("aria-controls") ?? "")?.textContent;
    expect(text).toContain("Other currencies with the rate of May 1.");
    expect(text).toContain("+ £50 not converted");
    expect(text).not.toContain("Beta");
  });

  it("says which have gone quiet, in words", () => {
    draw({
      quietAfter: 10,
      deals: [
        deal("1", "Alpha", { lastContact: "2026-04-23" }),
        deal("2", "Beta", { lastContact: "2026-04-24" }),
        deal("3", "Gamma", { lastContact: "soon" }),
      ],
    });
    expect(screen.getByText("Quiet for 11 days")).toBeTruthy();
    expect(screen.getAllByText(/^Quiet/)).toHaveLength(1);
  });

  it("follows the filters, which stand in the address", async () => {
    draw();
    fireEvent.change(screen.getByRole("combobox", { name: "Owner" }), { target: { value: "Bo" } });
    expect(screen.getByRole("button", { name: "Expected €12" })).toBeTruthy();
    expect(screen.getByText("1 deal")).toBeTruthy();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzz" } });
    expect(screen.getByText("No deals match.")).toBeTruthy();
    await passTime(1_000);
    expect(window.location.search).toContain("owner=Bo");
    expect(window.location.search).toContain("q=zzz");
  });

  it("moves at once where nothing is asked, and keeps the focus with the deal", async () => {
    const { server } = draw();
    await choose("Gamma", "Move to First talk");
    expect(companies("First talk")).toContain("Gamma");
    expect(server.move.mock.calls).toEqual([[{ id: "3", to: "lead", answer: undefined }]]);
    expect(document.activeElement).toBe(menuOf("Gamma"));
  });

  it("asks at the card, and Cancel and Escape put it back", async () => {
    const { server } = draw();
    await choose("Alpha", "Move to Offer");
    expect(companies("Offer")).toContain("Alpha");
    expect(document.activeElement).toBe(within(ask()).getByRole("textbox"));
    fireEvent.click(within(ask()).getByRole("button", { name: "Cancel" }));
    expect(companies("Offer")).not.toContain("Alpha");
    expect(document.activeElement).toBe(menuOf("Alpha"));
    await choose("Alpha", "Move to Offer");
    fireEvent.keyDown(within(ask()).getByRole("textbox"), { key: "Escape" });
    expect(ask()).toBeNull();
    expect(companies("First talk")).toContain("Alpha");
    expect(server.move).not.toHaveBeenCalled();
  });

  it("sends the answer, and says when it is missing", async () => {
    const { server } = draw();
    await choose("Alpha", "Move to Offer");
    answer(" ");
    expect(screen.getByText("Fill this in.")).toBeTruthy();
    answer("nothing");
    expect(screen.getByText("Write an amount above 0.")).toBeTruthy();
    expect(server.move).not.toHaveBeenCalled();
    answer("12.5");
    expect(server.move).toHaveBeenCalledWith({ id: "1", to: "offer", answer: "12.5" });
    expect(ask()).toBeNull();
    expect(companies("Offer")).toContain("Alpha");
  });

  it("asks for a day where the stage does", async () => {
    const { server } = draw();
    await choose("Alpha", "Move to Agreed");
    answer("2026-05-20");
    expect(server.move).toHaveBeenCalledWith({ id: "1", to: "agreed", answer: "2026-05-20" });
  });

  it("closes as won at once, and as lost with a reason only", async () => {
    const { server } = draw();
    await choose("Beta", "Won");
    expect(server.close).toHaveBeenCalledWith({ id: "2", as: "won", reason: undefined });
    expect(screen.queryByText("Beta")).toBeNull();
    expect(document.activeElement?.textContent).toBe("2 deals");
    await choose("Alpha", "Lost");
    expect(server.close).toHaveBeenCalledTimes(1);
    answer(" ");
    expect(server.close).toHaveBeenCalledTimes(1);
    answer("Too dear");
    expect(server.close).toHaveBeenLastCalledWith({ id: "1", as: "lost", reason: "Too dear" });
    expect(screen.queryByText("Alpha")).toBeNull();
  });

  it("puts a refused one back, with why", async () => {
    const { server } = draw();
    server.move.mockResolvedValueOnce({ ok: false, message: "Closed quarter." });
    await choose("Gamma", "Move to First talk");
    expect(companies("Offer")).toEqual(["Gamma"]);
    const why = "Gamma stays where it was: Closed quarter.";
    fireEvent.click(screen.getByRole("button", { name: "Dismiss", description: why }));
    expect(screen.queryByRole("button", { name: "Dismiss" })).toBeNull();
  });

  it("says that it didn't work for a thrown error", async () => {
    const { server } = draw();
    server.close.mockRejectedValueOnce(undefined);
    await choose("Beta", "Won");
    expect(companies("First talk")).toContain("Beta");
    expect(screen.getByText("Beta stays where it was: That didn’t work. Try again.")).toBeTruthy();
  });

  it("lets an older refusal take nothing back that came after it", async () => {
    const { server } = draw();
    const slow = later();
    server.move.mockReturnValueOnce(slow.promise);
    await choose("Gamma", "Move to First talk");
    await choose("Gamma", "Move to Agreed");
    answer("2026-05-20");
    await act(async () => slow.resolve({ ok: false, message: "No." }));
    expect(companies("Agreed")).toContain("Gamma");
    expect(screen.queryByText(/stays where it was/)).toBeNull();
  });

  it("takes the app's word once it says something else", async () => {
    const { again } = draw();
    await choose("Gamma", "Move to First talk");
    again({ deals: [some[0] as data.Deal, { ...(some[2] as data.Deal), stage: "agreed" }] });
    expect(companies("Agreed")).toContain("Gamma");
  });

  it("drops the question when somebody else moves the deal, and says so", async () => {
    const { again, server } = draw();
    await choose("Alpha", "Move to Offer");
    act(() => within(ask()).getByRole("textbox").focus());
    again({ deals: [{ ...(some[0] as data.Deal), stage: "agreed" }, ...some.slice(1)] });
    await passTime(600);
    expect(ask()).toBeNull();
    expect(companies("Agreed")).toContain("Alpha");
    expect(screen.getAllByText("Alpha was changed by somebody else meanwhile.")).not.toHaveLength(
      0,
    );
    expect(document.activeElement).toBe(menuOf("Alpha"));
    expect(server.move).not.toHaveBeenCalled();
  });

  it("keeps the focus on the page when the focused deal is closed by somebody else", () => {
    const { again } = draw();
    act(() => menuOf("Beta").focus());
    again({ deals: [some[0] as data.Deal, { ...(some[1] as data.Deal), closed: "won" }] });
    expect(document.activeElement?.textContent).toBe("1 deal");
  });

  it("converts nothing with the rate of the sample", () => {
    draw({ deals: [deal("1", "Alpha", { amount: 100, currency: "USD" })] });
    expect(column("First talk").textContent).toContain("+ $100 not converted");
    expect(column("First talk").textContent).not.toContain("€92");
  });

  it("says at the expected sum that a deal is missing from it", () => {
    draw({ deals: [some[2] as data.Deal, deal("1", "Alpha", { currency: "USD" })] });
    expect(
      screen.getByRole("button", { name: "Expected €12 without 1 deal that has no rate" }),
    ).toBeTruthy();
  });

  it("takes a deal whose amount nobody knows yet", () => {
    draw({ deals: [deal("1", "Alpha", { amount: undefined }), deal("2", "Beta")] });
    expect(column("First talk").textContent).toContain("2 deals · €100");
    expect(screen.getByText("No amount yet")).toBeTruthy();
  });

  it("shows the deals of a stage that it doesn't know, and moves none there", async () => {
    draw({ deals: [...some, deal("4", "Delta", { stage: "gone" })] });
    expect(companies("Other stage")).toEqual(["Delta"]);
    fireEvent.click(screen.getByRole("button", { name: "Move Alpha" }));
    await passTime(50);
    expect(screen.getAllByRole("menuitem").map((entry) => entry.textContent)).toEqual([
      "Move to Offer",
      "Move to Agreed",
    ]);
  });

  it("describes each stage, also one with a blank in its id", () => {
    draw({
      stages: [{ id: "first talk", label: "First talk", chance: 0.1 }],
      deals: [deal("1", "Alpha", { stage: "first talk" })],
    });
    const described = column("First talk").getAttribute("aria-describedby") ?? "";
    expect(document.getElementById(described)?.textContent).toBe("1 deal · €100");
  });

  it("finds a company without its accents, and leads to the record", () => {
    draw({ deals: [deal("1", "Café Öst", { href: "/deals/1" }), deal("2", "Beta")] });
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "cafe ost" } });
    expect(companies("First talk")).toEqual(["Café Öst"]);
    expect(screen.getByRole("link", { name: "Café Öst" }).getAttribute("href")).toBe("/deals/1");
  });

  it("draws a deal's link with the app's own, and none that runs a script", () => {
    draw({
      deals: [
        deal("1", "Alpha", { href: "/1" }),
        deal("2", "Beta", { href: "java\nscript:alert(1)" }),
      ],
      renderLink: ({ href }) => <Own href={href} />,
    });
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(["Alpha"]);
    expect(links[0]?.hasAttribute("data-own")).toBe(true);
  });

  it("reads an amount as it is written there, names its currency and shows it at once", async () => {
    const { server } = draw({
      locale: "de-DE",
      deals: [deal("1", "Alpha", { currency: "USD" })],
      rates: { day: "2026-05-01", values: { USD: 0.5 } },
    });
    await choose("Alpha", "Move to Offer");
    expect(screen.getByRole("textbox", { name: "Amount of the offer in USD" })).toBeTruthy();
    answer("1.250,5");
    expect(server.move).toHaveBeenCalledWith({ id: "1", to: "offer", answer: "1250.5" });
    const shown = column("Offer").textContent?.replace(/\s/g, " ");
    expect(shown).toContain("1.250,50 $");
    expect(shown).toContain("625,25 €");
  });

  it("asks in the words of the stage, and for a loss in others", async () => {
    draw({
      stages: [
        ...data.stages.slice(0, 2),
        { id: "agreed", label: "Agreed", chance: 0.8, asks: "day", question: "Starts on" },
        { id: "rest", label: "On hold", chance: 0.1, asks: "reason" },
      ],
    });
    await choose("Alpha", "Move to On hold");
    expect(screen.getByRole("textbox", { name: "Why does it go there?" })).toBeTruthy();
    await choose("Beta", "Move to Agreed");
    expect(screen.getByLabelText("Starts on")).toBeTruthy();
  });

  it("closes nothing as lost that was dragged on from that question", async () => {
    const { server } = draw();
    await choose("Alpha", "Lost");
    expect(screen.getByRole("textbox", { name: "Why was it lost?" })).toBeTruthy();
    await chooseAtHandle("Alpha", "Move to Agreed");
    answer("2026-05-20");
    expect(server.close).not.toHaveBeenCalled();
    expect(server.move).toHaveBeenCalledWith({ id: "1", to: "agreed", answer: "2026-05-20" });
  });

  it("asks nothing for a deal that goes back to where it was", async () => {
    const { server } = draw();
    await choose("Gamma", "Move to Agreed");
    await chooseAtHandle("Gamma", "Move to Offer");
    expect(ask()).toBeNull();
    expect(companies("Offer")).toEqual(["Gamma"]);
    expect(server.move).not.toHaveBeenCalled();
  });

  it("takes its own earlier move for nobody else's", async () => {
    const { again, server } = draw();
    await choose("Gamma", "Move to First talk");
    await choose("Gamma", "Move to Agreed");
    again({ deals: [...some.slice(0, 2), { ...(some[2] as data.Deal), stage: "lead" }] });
    await passTime(600);
    expect(screen.queryByText("Gamma was changed by somebody else meanwhile.")).toBeNull();
    answer("2026-05-20");
    expect(server.move).toHaveBeenLastCalledWith({ id: "3", to: "agreed", answer: "2026-05-20" });
    expect(companies("Agreed")).toEqual(["Gamma"]);
  });

  it("puts a deal back to where its last move has brought it, and not before that", async () => {
    draw();
    await choose("Gamma", "Move to First talk");
    await choose("Gamma", "Move to Agreed");
    fireEvent.click(within(ask()).getByRole("button", { name: "Cancel" }));
    expect(companies("First talk")).toContain("Gamma");
  });

  it("lets go of a move once the app shows it", async () => {
    const { again } = draw();
    const at = (stage: string) => [...some.slice(0, 2), { ...(some[2] as data.Deal), stage }];
    await choose("Gamma", "Move to First talk");
    again({ deals: at("lead") });
    // Somebody else puts it back to the stage that it was in before.
    again({ deals: at("offer") });
    expect(companies("Offer")).toEqual(["Gamma"]);
  });

  it("brings the focus back with a refused one, and takes it from nobody else", async () => {
    const { server } = draw();
    const [first, second, third] = [later(), later(), later()];
    server.move.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    server.close.mockReturnValueOnce(third.promise);
    await choose("Gamma", "Move to First talk");
    await act(async () => first.resolve({ ok: false }));
    expect(companies("Offer")).toEqual(["Gamma"]);
    expect(document.activeElement).toBe(menuOf("Gamma"));
    await choose("Gamma", "Move to First talk");
    act(() => menuOf("Beta").focus());
    await act(async () => second.resolve({ ok: false }));
    expect(document.activeElement).toBe(menuOf("Beta"));
    // Closed, it had left the board, and the focus had gone to the number of the deals.
    await choose("Beta", "Won");
    await act(async () => third.resolve({ ok: false }));
    expect(document.activeElement).toBe(menuOf("Beta"));
  });

  it("takes no focus from somebody who has pressed beside it", async () => {
    const { again } = draw();
    act(() => menuOf("Beta").focus());
    await act(async () => menuOf("Beta").blur());
    again({ deals: some.slice(0, 1) });
    expect(document.activeElement).toBe(document.body);
  });

  it("tells a move once, and only when it is made", async () => {
    draw();
    await chooseAtHandle("Gamma", "Move to Agreed");
    await passTime(700);
    expect(said()).toBe("");
    answer("2026-05-20");
    await passTime(700);
    expect(said()).toBe("Gamma moved to Agreed");
  });

  it("names the company of a refused one that is gone by then", async () => {
    const { server, again } = draw();
    const slow = later();
    server.move.mockReturnValueOnce(slow.promise);
    await choose("Gamma", "Move to First talk");
    again({ deals: some.slice(0, 2) });
    await act(async () => slow.resolve({ ok: false, message: "It was deleted." }));
    expect(screen.queryByText(/^3 stays/)).toBeNull();
  });

  it("says when no answer comes, until one does", async () => {
    const { server } = draw();
    const slow = later();
    server.move.mockReturnValueOnce(slow.promise);
    await choose("Gamma", "Move to First talk");
    await passTime(31_000);
    const words = "No answer yet about Gamma: nobody knows whether it arrived.";
    expect(screen.getByText(words, { selector: "p" })).toBeTruthy();
    await act(async () => slow.resolve({ ok: true }));
    expect(screen.queryByText(words, { selector: "p" })).toBeNull();
  });

  it("says that the sample sent nothing", async () => {
    render(<DealsBoard />);
    await choose("Pinnock Fencing", "Won");
    await passTime(500);
    expect(screen.getByText("This is a sample: nothing was sent. Pass actions.")).toBeTruthy();
  });

  it("keeps the app's own handlers, name and ref", () => {
    const ref = vi.fn();
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    draw({
      ...({ ref, onFocus, onBlur } as DealsBoardProps),
      "aria-label": "Mine",
      "aria-labelledby": undefined,
    });
    const root = screen.getByRole("region", { name: "Mine" });
    act(() => menuOf("Alpha").focus());
    act(() => menuOf("Alpha").blur());
    expect(onFocus).toHaveBeenCalled();
    expect(onBlur).toHaveBeenCalled();
    expect(ref).toHaveBeenCalledWith(root);
  });
});
