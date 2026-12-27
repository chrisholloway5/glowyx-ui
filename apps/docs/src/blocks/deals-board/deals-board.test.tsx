// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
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
const menuOf = (company: string) => screen.getByRole("button", { name: `Actions for ${company}` });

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

  it("expects amount times chance to the cent, and opens it as a list", async () => {
    draw({ deals: [deal("1", "Alpha", { amount: 10.1, chance: 0.33 }), ...some.slice(2)] });
    // 3.333 is 3.33, and 30 × 40 % is 12.
    fireEvent.click(screen.getByRole("button", { name: "Expected €15.33" }));
    await passTime(100);
    expect(screen.getByRole("dialog").textContent).toContain("€10.10 × 33% = €3.33");
    expect(screen.getByRole("dialog").textContent).toContain("€30 × 40% = €12");
  });

  it("converts other currencies with the rate's day, and keeps apart what has no rate", async () => {
    draw({
      deals: [
        deal("1", "Alpha", { amount: 100, currency: "USD" }),
        deal("2", "Beta", { amount: 50, currency: "GBP" }),
      ],
      rates: { day: "2026-05-01", values: { USD: 0.9 } },
    });
    expect(column("First talk").textContent).toContain("€90");
    expect(column("First talk").textContent).toContain("+ £50 not converted");
    fireEvent.click(screen.getByRole("button", { name: "Expected €9" }));
    await passTime(100);
    const text = screen.getByRole("dialog").textContent;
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
    answer("nothing");
    expect(screen.getByText("Fill this in.")).toBeTruthy();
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
    expect(screen.getByRole("alert").textContent).toContain(
      "Gamma stays where it was: Closed quarter.",
    );
    fireEvent.click(within(screen.getByRole("alert")).getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("says that it didn't work for a thrown error", async () => {
    const { server } = draw();
    server.close.mockRejectedValueOnce(undefined);
    await choose("Beta", "Won");
    expect(companies("First talk")).toContain("Beta");
    expect(screen.getByRole("alert").textContent).toContain("That didn’t work.");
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
    expect(screen.queryByRole("alert")).toBeNull();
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
