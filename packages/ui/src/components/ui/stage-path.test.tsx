import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type FormEvent } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DateSettingsProvider } from "../../hooks/use-date-settings.js";
import { StagePath, type StagePathProps, type StagePathStage } from "./stage-path.js";

const stages: StagePathStage[] = [
  { id: "new", label: "New", needs: [{ id: "n", label: "Contact named", done: true }] },
  {
    id: "talk",
    label: "Talks",
    usualDays: 7,
    needs: [
      { id: "b", label: "Budget known", done: false, href: "/budget" },
      { id: "d", label: "Date set", done: true },
    ],
  },
  { id: "offer", label: "Offer" },
  { id: "sign", label: "Signing" },
  { id: "live", label: "Live" },
];
const ends = [
  { id: "won", label: "Won", kind: "won" },
  { id: "lost", label: "Lost", kind: "lost" },
] as const;
const done = (on: boolean): StagePathStage[] =>
  stages.map((stage) =>
    stage.id === "talk"
      ? { ...stage, needs: stage.needs?.map((need) => ({ ...need, done: on })) }
      : stage,
  );

const said = () => screen.queryAllByRole("status").map((node) => node.textContent);
const to = (name: string) => screen.getByRole("button", { name: `Move to ${name}` });
const current = () => document.querySelector("[aria-current=step]");
const later = () => {
  let yes!: () => void;
  let no!: (error?: unknown) => void;
  const promise = new Promise<void>((resolve, reject) => {
    yes = resolve;
    no = reject;
  });
  return { promise, yes, no };
};
const path = (more: Partial<StagePathProps> = {}) => (
  <StagePath stages={stages} value="talk" locale="en-US" onMove={() => {}} {...more} />
);

describe("StagePath", () => {
  it("marks the current stage and says which can be moved to", () => {
    render(path());
    expect(screen.getByRole("list", { name: "Stages" }).children).toHaveLength(5);
    expect(current()).toHaveTextContent("Current stage: Talks");
    expect(screen.getAllByRole("button", { name: /^Move to/ })).toHaveLength(4);
    expect(document.querySelector("[data-state=passed]")).toHaveTextContent("New");
  });

  it("has no buttons when read only, without a handler, or when it can't go back", () => {
    const view = render(path({ readOnly: true, ends }));
    expect(screen.queryByRole("button", { name: /Move to|End as/ })).toBeNull();
    view.rerender(<StagePath stages={stages} value="talk" ends={ends} />);
    expect(screen.queryByRole("button", { name: /Move to|End as/ })).toBeNull();
    view.rerender(path({ allowBack: false }));
    expect(screen.queryByRole("button", { name: "Move to New" })).toBeNull();
    expect(screen.getByText("New").closest("[data-state]")).toHaveTextContent("Passed: New");
  });

  it("asks for what is missing in place, and moves once it is done from outside", async () => {
    const onMove = vi.fn();
    const view = render(path({ onMove }));
    await userEvent.click(to("Offer"));
    const question = screen.getByRole("group", { name: "Before Offer" });
    expect(question).toHaveFocus();
    expect(question).toHaveTextContent("Missing: Budget known");
    expect(question).toHaveTextContent("Done: Date set");
    expect(within(question).getByRole("link", { name: "Open: Budget known" })).toHaveAttribute(
      "href",
      "/budget",
    );
    const move = within(question).getByRole("button", { name: "Move" });
    await userEvent.click(move);
    expect(onMove).not.toHaveBeenCalled();
    view.rerender(path({ onMove, stages: done(true) }));
    expect(screen.getByText("Everything is done.")).toBeInTheDocument();
    await userEvent.click(within(question).getByRole("button", { name: "Move" }));
    expect(onMove).toHaveBeenCalledWith("offer", { from: "talk", note: undefined });
    expect(screen.queryByRole("group")).toBeNull();
  });

  it("closes the question with Cancel or Escape, back on its button", async () => {
    render(path());
    await userEvent.click(to("Offer"));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("group")).toBeNull();
    expect(to("Offer")).toHaveFocus();
    await userEvent.click(to("Offer"));
    await userEvent.keyboard("{Escape}");
    expect(to("Offer")).toHaveFocus();
  });

  it("refuses to skip with a reason, unless skipping is allowed", async () => {
    const onMove = vi.fn();
    const view = render(path({ onMove, stages: done(true) }));
    await userEvent.click(to("Signing"));
    expect(screen.getByText("Move to Offer first", { selector: "p" })).toBeInTheDocument();
    await waitFor(() => expect(said()).toContain("Move to Offer first"));
    expect(onMove).not.toHaveBeenCalled();
    view.rerender(path({ onMove, stages, allowSkip: true }));
    await userEvent.click(to("Signing"));
    expect(screen.getByRole("group", { name: "Before Signing" })).toHaveTextContent("Budget");
  });

  it("goes back without a question", async () => {
    const onMove = vi.fn();
    render(path({ onMove }));
    await userEvent.click(to("New"));
    expect(onMove).toHaveBeenCalledWith("new", { from: "talk", note: undefined });
  });

  it("shows the new stage while it moves, and takes one press", async () => {
    const answer = later();
    const onMove = vi.fn(() => answer.promise);
    render(path({ onMove, stages: done(true), since: "2026-01-01T00:00:00Z" }));
    await userEvent.click(to("Offer"));
    expect(current()).toHaveTextContent("Offer");
    expect(current()).toHaveAttribute("aria-busy", "true");
    expect(current()).toHaveFocus();
    expect(screen.queryByText(/in this stage|usually/)).toBeNull();
    expect(to("New")).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(to("New"));
    expect(onMove).toHaveBeenCalledTimes(1);
    await act(async () => answer.yes());
    // The app keeps its own stage, so nothing has moved, and nothing says so.
    expect(current()).toHaveTextContent("Talks");
    await act(() => new Promise((wait) => setTimeout(wait, 700)));
    expect(said()).not.toContain("Moved to Offer");
  });

  it("goes back to the old stage after a refusal, and says why once", async () => {
    render(path({ stages: done(true), onMove: () => Promise.reject(new Error("Locked.")) }));
    await userEvent.click(to("Offer"));
    await waitFor(() => expect(current()).toHaveTextContent("Talks"));
    expect(screen.getByText("Could not move to Offer. Locked.", { selector: "p" })).toBeVisible();
    expect(current()).toHaveFocus();
    await waitFor(() => expect(said()).toContain("Could not move to Offer. Locked."));
  });

  it("says a refusal without a reason in its own words", async () => {
    render(path({ stages: done(true), onMove: () => Promise.reject() }));
    await userEvent.click(to("Offer"));
    expect(await screen.findByText(/^Could not move to Offer/, { selector: "p" })).toBeVisible();
  });

  it("moves itself when nobody else holds the stage, and says it once", async () => {
    const changed = vi.fn();
    render(<StagePath stages={done(true)} defaultValue="talk" onValueChange={changed} />);
    await userEvent.click(to("Offer"));
    await waitFor(() => expect(current()).toHaveTextContent("Offer"));
    expect(changed).toHaveBeenCalledWith("offer", { from: "talk", note: undefined });
    await waitFor(() => expect(said()).toContain("Moved to Offer"));
  });

  it("doesn't let a late answer move the next record", async () => {
    const answer = later();
    const changed = vi.fn();
    const record = (key: string) => (
      <StagePath
        stages={done(true)}
        defaultValue="talk"
        resetKey={key}
        onMove={() => answer.promise}
        onValueChange={changed}
      />
    );
    const view = render(record("a"));
    await userEvent.click(to("Offer"));
    view.rerender(record("b"));
    expect(current()).toHaveTextContent("Talks");
    await act(async () => answer.yes());
    expect(current()).toHaveTextContent("Talks");
    expect(changed).not.toHaveBeenCalled();
    await act(() => new Promise((wait) => setTimeout(wait, 700)));
    expect(said().join("")).not.toContain("Moved");
  });

  it("keeps the focus when somebody else moves the stage or ends it", async () => {
    const view = render(path());
    to("Offer").focus();
    view.rerender(path({ value: "offer" }));
    expect(current()).toHaveFocus();
    await waitFor(() => expect(said()).toContain("Moved to Offer"));
    to("Signing").focus();
    view.rerender(path({ value: "offer", ends, ended: { id: "won" } }));
    expect(document.querySelector("[data-slot=stage-path-ended]")).toHaveFocus();
    await waitFor(() => expect(said()).toContain("Ended as Won"));
  });

  it("takes the question away when somebody else moves it", async () => {
    const view = render(path());
    await userEvent.click(to("Offer"));
    view.rerender(path({ value: "offer" }));
    expect(screen.queryByRole("group")).toBeNull();
    expect(current()).toHaveFocus();
    view.rerender(path());
    expect(screen.queryByRole("group")).toBeNull();
  });

  it("forgets what was refused once the stage is another", async () => {
    const view = render(path());
    await userEvent.click(to("Signing"));
    view.rerender(path({ value: "offer" }));
    expect(screen.queryByText("Move to Offer first", { selector: "p" })).toBeNull();
  });

  it("ends as won after a yes, and as lost only with a reason", async () => {
    const onMove = vi.fn();
    render(path({ onMove, ends }));
    await userEvent.click(screen.getByRole("button", { name: "End as Won" }));
    const won = screen.getByRole("group", { name: "End as Won" });
    await userEvent.click(within(won).getByRole("button", { name: "End as Won" }));
    expect(onMove).toHaveBeenLastCalledWith("won", { from: "talk", note: undefined });
    await userEvent.click(screen.getByRole("button", { name: "End as Lost" }));
    const lost = screen.getByRole("group", { name: "End as Lost" });
    await userEvent.click(within(lost).getByRole("button", { name: "End as Lost" }));
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Say why first.", { selector: "p" })).toBeInTheDocument();
    await userEvent.type(within(lost).getByRole("textbox", { name: "Reason" }), "  Too dear  ");
    expect(screen.queryByText("Say why first.", { selector: "p" })).toBeNull();
    await userEvent.click(within(lost).getByRole("button", { name: "End as Lost" }));
    expect(onMove).toHaveBeenLastCalledWith("lost", { from: "talk", note: "Too dear" });
  });

  it("offers the reasons it is given, and sends none that is no longer offered", async () => {
    const onMove = vi.fn();
    const view = render(path({ onMove, ends, reasons: ["Price", "Time"] }));
    await userEvent.click(screen.getByRole("button", { name: "End as Lost" }));
    const confirm = () =>
      userEvent.click(within(screen.getByRole("group")).getByRole("button", { name: /End as/ }));
    await userEvent.click(screen.getByRole("radio", { name: "Price" }));
    view.rerender(path({ onMove, ends, reasons: ["Time"] }));
    await confirm();
    expect(onMove).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("radio", { name: "Time" }));
    await confirm();
    expect(onMove).toHaveBeenLastCalledWith("lost", { from: "talk", note: "Time" });
  });

  it("ends by itself where nobody holds the end", async () => {
    render(<StagePath stages={stages} ends={ends} />);
    await userEvent.click(screen.getByRole("button", { name: "End as Won" }));
    await userEvent.click(
      within(screen.getByRole("group")).getByRole("button", { name: "End as Won" }),
    );
    expect(await screen.findByText("Ended as Won", { selector: "span" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Move to|End as/ })).toBeNull();
  });

  it("writes when and why it ended", () => {
    const view = render(
      <StagePath
        stages={stages}
        ends={ends}
        ended={{ id: "lost", at: "2026-05-03T12:00:00Z", reason: "Too dear" }}
        locale="en-US"
      />,
    );
    const line = view.container.querySelector("[data-slot=stage-path-ended]");
    expect(line).toHaveTextContent("Ended as LostMay 3, 2026Too dear");
    expect(line).toHaveAttribute("data-kind", "lost");
  });

  it("says how long it has been, and too long", () => {
    vi.useFakeTimers({ now: new Date("2026-05-02T12:00:00Z") });
    onTestFinished(() => void vi.useRealTimers());
    const view = render(path({ since: "2026-05-01T00:00:00Z" }));
    expect(screen.getByText("1 day in this stage")).toBeInTheDocument();
    view.rerender(path({ since: "2026-04-11T00:00:00Z" }));
    expect(screen.getByText("21 days, usually 7")).toBeInTheDocument();
    view.rerender(path({ since: "nonsense" }));
    expect(screen.queryByText(/day/)).toBeNull();
    view.rerender(path({ since: "2030-01-01T00:00:00Z" }));
    expect(screen.getByText("0 days in this stage")).toBeInTheDocument();
  });

  it("starts again for another record: stage, question, end and what was said", async () => {
    const props = { stages, ends, locale: "en-US" };
    const view = render(<StagePath {...props} resetKey="a" />);
    expect(current()).toHaveTextContent("New");
    await userEvent.click(to("Signing"));
    expect(screen.getByText("Move to Talks first", { selector: "p" })).toBeInTheDocument();
    view.rerender(<StagePath {...props} resetKey="b" />);
    expect(current()).toHaveTextContent("New");
    expect(screen.queryByText("Move to Talks first", { selector: "p" })).toBeNull();
    await userEvent.click(to("Talks"));
    await userEvent.click(to("Offer"));
    expect(screen.getByRole("group", { name: "Before Offer" })).toBeInTheDocument();
    view.rerender(<StagePath {...props} resetKey="c" />);
    expect(screen.queryByRole("group")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /Won/ }));
    await userEvent.click(
      within(screen.getByRole("group")).getByRole("button", { name: /Won|End/ }),
    );
    expect(screen.queryByRole("button", { name: /Move to/ })).toBeNull();
    view.rerender(<StagePath {...props} resetKey="d" />);
    expect(screen.getAllByRole("button", { name: /Move to/ })).toHaveLength(4);
  });

  it("writes one day too long in the singular", () => {
    vi.useFakeTimers({ now: new Date("2026-05-02T12:00:00Z") });
    onTestFinished(() => void vi.useRealTimers());
    const one = [{ id: "a", label: "A", usualDays: 0 }];
    render(path({ stages: one, value: "a", since: "2026-05-01T00:00:00Z" }));
    expect(screen.getByText("1 day, usually 0")).toBeInTheDocument();
  });

  it("keeps Escape to itself while it asks, and lets it through otherwise", async () => {
    const outer = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: it stands for a dialog around it
      <div onKeyDown={outer}>{path({ ends })}</div>,
    );
    await userEvent.click(to("Offer"));
    await userEvent.keyboard("{Escape}");
    expect(outer).not.toHaveBeenCalled();
    expect(screen.queryByRole("group")).toBeNull();
    await userEvent.keyboard("{Escape}");
    expect(outer).toHaveBeenCalled();
  });

  it("takes one press for an end, can cancel it, and offers no end while it moves", async () => {
    const answer = later();
    const onMove = vi.fn(() => answer.promise);
    render(path({ onMove, ends }));
    const end = () => screen.getByRole("button", { name: "End as Won" });
    await userEvent.click(end());
    await userEvent.click(
      within(screen.getByRole("group")).getByRole("button", { name: "Cancel" }),
    );
    expect(screen.queryByRole("group")).toBeNull();
    expect(end()).toHaveFocus();
    await userEvent.click(end());
    fireEvent.click(within(screen.getByRole("group")).getByRole("button", { name: "End as Won" }), {
      detail: 2,
    });
    expect(onMove).not.toHaveBeenCalled();
    await userEvent.click(to("New"));
    expect(end()).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(to("Offer"));
    expect(screen.queryByRole("group")).toBeNull();
    expect(onMove).toHaveBeenCalledTimes(1);
    await act(async () => answer.yes());
  });

  it("goes back without asking for what is undone, and links only what is missing", async () => {
    const onMove = vi.fn();
    const linked: StagePathStage[] = stages.map((stage) =>
      stage.id === "talk"
        ? {
            ...stage,
            needs: [
              { id: "b", label: "Budget known", done: false, href: "/budget" },
              { id: "d", label: "Date set", done: true, href: "/date" },
            ],
          }
        : stage,
    );
    render(path({ onMove, stages: linked }));
    await userEvent.click(to("Offer"));
    expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "/budget",
    ]);
    await userEvent.click(to("New"));
    expect(onMove).toHaveBeenCalledWith("new", { from: "talk", note: undefined });
    expect(screen.queryByRole("group")).toBeNull();
  });

  it("shows the narrow form with all stages in a menu", async () => {
    const onMove = vi.fn();
    render(path({ onMove, value: "new" }));
    const items = screen.getByRole("list", { name: "Stages" }).children;
    expect(items[1]).not.toHaveClass("@max-xl:hidden");
    expect(items[2]).toHaveClass("@max-xl:hidden");
    await userEvent.click(screen.getByRole("button", { name: "5 stages" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Talks" }));
    expect(onMove).toHaveBeenCalledWith("talk", { from: "new", note: undefined });
  });

  it("has no menu for three stages", () => {
    render(path({ stages: stages.slice(0, 3) }));
    expect(screen.queryByRole("button", { name: /stages/ })).toBeNull();
  });

  it("doesn't move on the second half of a double press", () => {
    const onMove = vi.fn();
    render(path({ onMove }));
    fireEvent.click(to("New"), { detail: 2 });
    expect(onMove).not.toHaveBeenCalled();
  });

  it("speaks another language and keeps the app's handlers and name", () => {
    const onFocus = vi.fn();
    const { container } = render(
      path({ labels: { moveTo: (name) => `Zu ${name}` }, onFocus, "aria-label": "Mine" }),
    );
    fireEvent.focus(screen.getByRole("button", { name: "Zu Offer" }));
    expect(onFocus).toHaveBeenCalled();
    expect(container.firstElementChild).toHaveAttribute("aria-label", "Mine");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(<StagePath stages={stages} ref={ref} className="opacity-50" />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(<StagePath stages={stages} />)).toContain("Offer");
  });

  it("has no axe violations", async () => {
    render(path({ ends, since: "2026-01-01T00:00:00Z" }));
    await userEvent.click(to("Offer"));
    await expectNoA11yViolations(document.body);
  });
});

describe("StagePath, while something else happens", () => {
  const open = (name: string) =>
    userEvent.click(screen.getByRole("button", { name: `End as ${name}` }));
  const question = () => screen.getByRole("group", { name: /^End as/ });
  const confirm = () => userEvent.click(within(question()).getByRole("button", { name: /^End/ }));
  const reason = () => within(question()).getByRole("textbox", { name: "Reason" });

  it("keeps the written reason when ending is refused", async () => {
    const answer = later();
    const onMove = vi.fn(() => answer.promise);
    render(path({ onMove, ends }));
    await open("Lost");
    await userEvent.type(reason(), "Too dear for them");
    await confirm();
    await confirm();
    expect(onMove).toHaveBeenCalledTimes(1);
    await act(async () => answer.no(new Error("Locked.")));
    expect(screen.getByText("Could not move to Lost. Locked.", { selector: "p" })).toBeVisible();
    expect(reason()).toHaveValue("Too dear for them");
    expect(question()).toContainElement(document.activeElement as HTMLElement);
  });

  it("closes the question once it has ended, with the focus on how", async () => {
    const answer = later();
    const view = render(path({ onMove: () => answer.promise, ends }));
    await open("Won");
    await confirm();
    await act(async () => answer.yes());
    expect(screen.queryByRole("group")).toBeNull();
    expect(current()).toHaveFocus();
    view.rerender(path({ ends, ended: { id: "won" } }));
    expect(document.querySelector("[data-slot=stage-path-ended]")).toHaveFocus();
  });

  it("can't be cancelled while it ends", async () => {
    const answer = later();
    render(path({ onMove: () => answer.promise, ends }));
    await open("Won");
    await confirm();
    await userEvent.click(within(question()).getByRole("button", { name: "Cancel" }));
    await userEvent.keyboard("{Escape}");
    expect(question()).toBeInTheDocument();
    await act(async () => answer.yes());
  });

  it("keeps the written reason when somebody else moves the stage meanwhile", async () => {
    const onMove = vi.fn();
    const view = render(path({ onMove, ends }));
    await open("Lost");
    await userEvent.type(reason(), "Too dear");
    view.rerender(path({ onMove, ends, value: "offer" }));
    expect(reason()).toHaveValue("Too dear");
    expect(reason()).toHaveFocus();
    await confirm();
    expect(onMove).toHaveBeenCalledWith("lost", { from: "offer", note: "Too dear" });
  });

  it("ends with Enter in the reason, and leaves a form around it alone", async () => {
    const onMove = vi.fn();
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(<form onSubmit={onSubmit}>{path({ onMove, ends })}</form>);
    await open("Lost");
    fireEvent.keyDown(reason(), { key: "Enter", isComposing: true });
    await userEvent.type(reason(), "{Enter}");
    expect(screen.getByText("Say why first.", { selector: "p" })).toBeInTheDocument();
    await userEvent.type(reason(), "Too dear{Enter}");
    expect(onMove).toHaveBeenCalledWith("lost", { from: "talk", note: "Too dear" });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("marks and holds a missing reason to its words", async () => {
    render(path({ ends }));
    await open("Lost");
    await confirm();
    expect(reason()).toHaveAccessibleDescription("Say why first.");
    expect(reason()).toHaveFocus();
  });

  it("counts anew once it has moved itself, and for another record from its own day", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, now: new Date("2026-05-10T12:00:00Z") });
    onTestFinished(() => void vi.useRealTimers());
    const own = (key: string) => (
      <StagePath
        stages={done(true)}
        defaultValue="talk"
        since="2026-05-01T00:00:00Z"
        resetKey={key}
      />
    );
    const view = render(own("a"));
    expect(screen.getByText("9 days, usually 7")).toBeInTheDocument();
    await userEvent.click(to("Offer"));
    expect(await screen.findByText("0 days in this stage")).toBeInTheDocument();
    view.rerender(own("b"));
    expect(screen.getByText("9 days, usually 7")).toBeInTheDocument();
  });

  it("counts from a plain day in the zone of the page", () => {
    vi.useFakeTimers({ now: new Date("2026-05-10T06:00:00Z") });
    onTestFinished(() => void vi.useRealTimers());
    render(
      <DateSettingsProvider timeZone="America/Los_Angeles" locale="en-US">
        {path({ since: "2026-05-07" })}
        {path({ ends, ended: { id: "won", at: "2026-05-07" } })}
      </DateSettingsProvider>,
    );
    // It is still the evening of the 9th there.
    expect(screen.getByText("2 days in this stage")).toBeInTheDocument();
    expect(screen.getByText("May 7, 2026")).toBeInTheDocument();
  });
});
