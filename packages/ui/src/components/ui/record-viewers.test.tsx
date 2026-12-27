import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { flushSync } from "react-dom";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import { RecordViewers, RecordViewersHere, type Viewer } from "./record-viewers.js";

const ana: Viewer = { id: "ana", name: "Ana", doing: "reading", part: "address" };
const ben: Viewer = { id: "ben", name: "Ben", doing: "writing", part: "prices" };
const cleo: Viewer = { id: "cleo", name: "Cleo", doing: "reading" };
const dov: Viewer = { id: "dov", name: "Dov", doing: "reading" };
const eve: Viewer = { id: "eve", name: "Eve", doing: "reading" };
const me: Viewer = { id: "me", name: "Me", doing: "reading", part: "prices" };
const parts = { address: "Address", prices: "Prices" };

const trigger = () => screen.getByRole("button", { name: /open|Nobody/ });
const rows = () =>
  [...document.querySelectorAll("[data-slot=record-viewers-name]")].map((row) => row.textContent);
const said = () =>
  document.querySelector("[data-slot=record-viewers] [data-slot=announcer]")?.textContent;

// As by hand: nothing is taken away in the instant in which it gets the focus.
const focusOn = (element: HTMLElement) => act(async () => element.focus());

afterEach(() => vi.useRealTimers());

function GoingApp() {
  return (
    <>
      <RecordViewers
        viewers={[ben]}
        parts={parts}
        onGoTo={() => document.getElementById("prices")?.focus()}
        locale="en-US"
      />
      <input id="prices" aria-label="Price" />
    </>
  );
}

describe("RecordViewers", () => {
  it("draws nothing when nobody else is there", () => {
    const { container, rerender } = render(<RecordViewers viewers={[]} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<RecordViewers viewers={[me]} self="me" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("keeps what is inside when nobody else is there", () => {
    render(
      <RecordViewers viewers={[]}>
        <h2>Order</h2>
      </RecordViewers>,
    );
    expect(screen.getByRole("heading", { name: "Order" })).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("names who has it open, and who is writing", () => {
    render(<RecordViewers viewers={[ana, ben, cleo, dov, eve]} locale="en-US" />);
    expect(trigger()).toHaveAccessibleName("Ana, Ben, and 3 more have this open, Ben is writing");
  });

  it("says one person in the singular", () => {
    render(<RecordViewers viewers={[ana]} locale="en-US" />);
    expect(trigger()).toHaveAccessibleName("Ana has this open");
  });

  it("draws at most max faces and counts the rest", () => {
    render(<RecordViewers viewers={[ana, ben, cleo, dov, eve]} max={2} locale="en-US" />);
    expect(document.querySelectorAll("[data-slot=avatar]")).toHaveLength(2);
    expect(document.querySelector("[data-slot=record-viewers-rest]")).toHaveTextContent("+3");
  });

  it("never lists oneself", async () => {
    const user = userEvent.setup();
    render(<RecordViewers viewers={[me, ana]} self="me" locale="en-US" />);
    await user.click(trigger());
    expect(rows()).toEqual(["Ana"]);
  });

  it("keeps the order by arrival when one leaves or the list is sorted again", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<RecordViewers viewers={[ana, ben, cleo]} locale="en-US" />);
    await user.click(trigger());
    rerender(<RecordViewers viewers={[dov, cleo, ben, ana]} locale="en-US" />);
    expect(rows()).toEqual(["Ana", "Ben", "Cleo", "Dov"]);
    rerender(<RecordViewers viewers={[dov, cleo, ana]} locale="en-US" />);
    expect(rows()).toEqual(["Ana", "Cleo", "Dov"]);
  });

  it("an open list shows part, doing, since when, and goes to a part", async () => {
    const user = userEvent.setup();
    const onGoTo = vi.fn();
    render(
      <RecordViewers
        viewers={[{ ...ben, since: "2026-12-24T10:00:00Z" }, cleo]}
        parts={parts}
        onGoTo={onGoTo}
        locale="en-US"
      />,
    );
    await user.click(trigger());
    const list = screen.getByRole("dialog");
    expect(list).toHaveTextContent("Prices");
    expect(list).toHaveTextContent("Writing");
    expect(list).toHaveTextContent("Came");
    // Cleo is in no part: one button only.
    expect(within(list).getAllByRole("button", { name: /Go to/ })).toHaveLength(1);
    await user.click(within(list).getByRole("button", { name: "Go to Prices" }));
    expect(onGoTo).toHaveBeenCalledWith("prices", expect.objectContaining({ id: "ben" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it("leaves the focus where the app put it when going to a part", async () => {
    const user = userEvent.setup();
    render(<GoingApp />);
    await user.click(trigger());
    await user.click(screen.getByRole("button", { name: "Go to Prices" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("draws no Go to button without onGoTo, nor for a part that has no name", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<RecordViewers viewers={[ben]} parts={parts} />);
    await user.click(trigger());
    expect(screen.queryByRole("button", { name: /Go to/ })).toBeNull();
    rerender(
      <RecordViewers viewers={[{ ...ben, part: "other" }]} parts={parts} onGoTo={() => {}} />,
    );
    expect(screen.queryByRole("button", { name: /Go to/ })).toBeNull();
  });

  it("an open list survives a change, and the focus stays in it", async () => {
    const user = userEvent.setup();
    const props = { parts, onGoTo: () => {}, locale: "en-US" };
    const { rerender } = render(<RecordViewers viewers={[ana, ben]} {...props} />);
    await user.click(trigger());
    await focusOn(screen.getByRole("button", { name: "Go to Address" }));
    rerender(<RecordViewers viewers={[ben]} {...props} />);
    const list = screen.getByRole("dialog");
    await waitFor(() => expect(list).toContainElement(document.activeElement as HTMLElement));
    expect(document.activeElement).not.toBe(document.body);
  });

  it("the last one leaving keeps the focus off the page, on the button", async () => {
    const user = userEvent.setup();
    const { rerender, container } = render(<RecordViewers viewers={[ana]} locale="en-US" />);
    act(() => trigger().focus());
    rerender(<RecordViewers viewers={[]} locale="en-US" />);
    expect(trigger()).toHaveFocus();
    expect(trigger()).toHaveAccessibleName("Nobody else has this open");
    await user.tab();
    expect(container).toBeEmptyDOMElement();
  });

  it("the last one leaving an open list keeps it open, and then goes", async () => {
    const user = userEvent.setup();
    const { rerender, container } = render(
      <RecordViewers viewers={[ana]} parts={parts} onGoTo={() => {}} locale="en-US" />,
    );
    await user.click(trigger());
    await focusOn(screen.getByRole("button", { name: "Go to Address" }));
    rerender(<RecordViewers viewers={[]} locale="en-US" />);
    expect(screen.getByRole("dialog")).toHaveTextContent("Nobody else has this open");
    await waitFor(() => expect(document.activeElement).not.toBe(document.body));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(trigger()).toHaveFocus());
    await act(() => new Promise((done) => setTimeout(done, 100)));
    expect(screen.getByText("Nobody else has this open")).toBeInTheDocument();
    await user.tab();
    expect(container).toBeEmptyDOMElement();
  });

  it("waits for the focus to come back, however long that takes", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<RecordViewers viewers={[ana]} />);
    await user.click(trigger());
    rerender(<RecordViewers viewers={[]} />);
    await waitFor(() => expect(document.activeElement).not.toBe(document.body));
    // A slow machine: any short time the component might allow is up, and the page drawn, before the
    // focus is back. Frames (under 20 ms) and the patience of `waitFor` (seconds) are left as they are.
    const real = window.setTimeout;
    const slow = vi.spyOn(window, "setTimeout").mockImplementation(((run: () => void, ms = 0) => {
      if (ms < 20 || ms > 500) return real(run, ms);
      queueMicrotask(() => flushSync(run));
      return 0;
    }) as typeof window.setTimeout);
    try {
      await user.keyboard("{Escape}");
      await waitFor(() => expect(trigger()).toHaveFocus());
    } finally {
      slow.mockRestore();
    }
  });

  it("goes when a press outside closed the list of nobody", async () => {
    const user = userEvent.setup();
    const { rerender, container } = render(
      <>
        <RecordViewers viewers={[ana]} />
        <input aria-label="Elsewhere" />
      </>,
    );
    await user.click(trigger());
    rerender(
      <>
        <RecordViewers viewers={[]} />
        <input aria-label="Elsewhere" />
      </>,
    );
    await user.click(screen.getByRole("textbox"));
    await waitFor(() => expect(container.querySelector("[data-slot=record-viewers]")).toBeNull());
  });

  it("an idle viewer is dimmed and said to be away, and not said to be writing", async () => {
    const user = userEvent.setup();
    render(<RecordViewers viewers={[{ ...ben, idle: true }]} locale="en-US" />);
    expect(trigger()).toHaveAccessibleName("Ben has this open");
    await user.click(trigger());
    expect(screen.getByRole("dialog")).toHaveTextContent("Away");
    expect(screen.getByRole("dialog")).not.toHaveTextContent("Writing");
    expect(document.querySelector("li")).toHaveAttribute("data-idle");
  });

  it("says who begins to write in your part, once in ten seconds", async () => {
    vi.useFakeTimers();
    const quiet = { ...ana, part: "prices" };
    const draw = (viewers: Viewer[]) => (
      <RecordViewers viewers={[me, ...viewers]} self="me" parts={parts} announce locale="en-US" />
    );
    const { rerender } = render(draw([quiet]));
    await passTime(1000);
    expect(said()).toBe("");
    rerender(draw([{ ...quiet, doing: "writing" }]));
    await passTime(600);
    expect(said()).toBe("Ana is writing in Prices");
    await passTime(5000);
    rerender(
      draw([
        { ...quiet, doing: "writing" },
        { ...ben, part: "prices" },
      ]),
    );
    await passTime(600);
    expect(said()).not.toContain("Ben");
    // Later, as Ben is still at it.
    await passTime(4500, 500);
    expect(said()).toBe("Ben is writing in Prices");
    rerender(draw([quiet, { ...ben, part: "prices" }, { ...cleo, doing: "writing" }]));
    await passTime(12_000, 1000);
    // Cleo writes in no part of the reader's.
    expect(said()).toBe("");
    rerender(draw([{ ...quiet, doing: "writing" }]));
    await passTime(600);
    expect(said()).toBe("Ana is writing in Prices");
  });

  it("says nothing without announce, without a part of one's own, or at first", async () => {
    vi.useFakeTimers();
    const writing: Viewer = { ...ana, part: "prices", doing: "writing" };
    const { rerender } = render(<RecordViewers viewers={[me, writing]} self="me" announce />);
    await passTime(1000);
    expect(said()).toBe("");
    rerender(<RecordViewers viewers={[me]} self="me" />);
    rerender(<RecordViewers viewers={[me, writing]} self="me" />);
    await passTime(1000);
    expect(said() ?? "").toBe("");
    rerender(<RecordViewers viewers={[{ ...me, part: undefined }, ben]} self="me" announce />);
    await passTime(1000);
    expect(said()).toBe("");
  });

  it("one person in two tabs is one, as they are in the livelier one, and is in both parts", async () => {
    const user = userEvent.setup();
    const tabs: Viewer[] = [
      { ...ana, idle: true },
      cleo,
      { ...ana, doing: "writing", part: "prices" },
    ];
    const { container } = render(
      <RecordViewers viewers={tabs} parts={parts} locale="en-US">
        <RecordViewersHere part="address" data-testid="address" />
        <RecordViewersHere part="prices" data-testid="prices" />
      </RecordViewers>,
    );
    expect(trigger()).toHaveAccessibleName("Ana and Cleo have this open, Ana is writing");
    expect(screen.getByTestId("address")).toHaveTextContent(/Ana is here$/);
    expect(screen.getByTestId("prices")).toHaveTextContent("Ana is here, Ana is writing");
    expect(container.querySelectorAll("[data-slot=record-viewers-face]")).toHaveLength(4);
    await user.click(trigger());
    expect(rows()).toEqual(["Ana", "Cleo"]);
    expect(screen.getByRole("dialog")).toHaveTextContent("Writing · Prices");
  });

  it("says who begins in the part of either of one's own tabs", async () => {
    vi.useFakeTimers();
    const draw = (...viewers: Viewer[]) => (
      <RecordViewers
        viewers={[{ ...me, part: "address" }, me, ...viewers]}
        self="me"
        parts={parts}
        announce
      />
    );
    const { rerender } = render(draw());
    rerender(draw(ben));
    await passTime(600);
    expect(said()).toBe("Ben is writing in Prices");
  });

  it("says a second one who begins as soon as the ten seconds are over, if they still write", async () => {
    vi.useFakeTimers();
    const draw = (...viewers: Viewer[]) => (
      <RecordViewers viewers={[me, ...viewers]} self="me" parts={parts} announce locale="en-US" />
    );
    const cleoWrites: Viewer = { ...cleo, doing: "writing", part: "prices" };
    const dovWrites: Viewer = { ...dov, doing: "writing", part: "prices" };
    const { rerender } = render(draw());
    rerender(draw(ben));
    await passTime(600);
    expect(said()).toBe("Ben is writing in Prices");
    rerender(draw(ben, dovWrites, cleoWrites));
    rerender(draw(ben, dov, cleoWrites));
    await passTime(9000, 1000);
    expect(said()).toBe("");
    await passTime(1500, 500);
    expect(said()).toBe("Cleo is writing in Prices");
    await passTime(20_000, 1000);
    expect(said()).toBe("");
  });

  it("a connection that breaks for a moment is no new beginning, and changes no place", async () => {
    vi.useFakeTimers();
    const draw = (...viewers: Viewer[]) => (
      <RecordViewers viewers={[me, ...viewers]} self="me" parts={parts} announce locale="en-US" />
    );
    const { rerender } = render(draw(ana));
    rerender(draw(ana, ben, cleo));
    await passTime(600);
    expect(said()).toBe("Ben is writing in Prices");
    await passTime(12_000, 1000);
    rerender(draw(ana, cleo));
    await passTime(2000);
    rerender(draw(ana, cleo, ben));
    await passTime(12_000, 1000);
    expect(said()).toBe("");
    expect(trigger()).toHaveAccessibleName("Ana, Ben, and Cleo have this open, Ben is writing");
    // Later they do begin again.
    rerender(draw(ana, cleo, { ...ben, doing: "reading" }));
    await passTime(11_000, 1000);
    rerender(draw(ana, cleo, ben));
    await passTime(600);
    expect(said()).toBe("Ben is writing in Prices");
  });

  it("nobody came in the future, when the clock of the server is ahead", async () => {
    const user = userEvent.setup();
    const at = Date.now();
    render(
      <RecordViewers
        viewers={[
          { ...ana, since: at + 150_000 },
          { ...ben, since: at - 300_000 },
          { ...cleo, since: "soon" },
        ]}
        parts={parts}
        locale="en-US"
      />,
    );
    await user.click(trigger());
    const [first, second, third] = document.querySelectorAll("[data-slot=record-viewers-about]");
    expect(first).toHaveTextContent("Reading · Address · Came now");
    expect(second).toHaveTextContent("Writing · Prices · Came 5 minutes ago");
    expect(third).toHaveTextContent(/^Reading$/);
  });

  it("who comes long after the page was opened came just now, whatever the server's time was", async () => {
    const user = userEvent.setup();
    const at = Date.now();
    render(<RecordViewers viewers={[{ ...ana, since: at }]} now={at - 600_000} locale="en-US" />);
    await user.click(trigger());
    expect(document.querySelector("[data-slot=record-viewers-about]")).toHaveTextContent(
      "Came now",
    );
  });

  it("writes how many more there are as the language does", () => {
    render(<RecordViewers viewers={[ana, ben, cleo, dov, eve]} max={2} locale="ar-EG" />);
    expect(document.querySelector("[data-slot=record-viewers-rest]")?.textContent).toContain("٣");
  });

  it("knows no part by a name that every object has", async () => {
    const user = userEvent.setup();
    render(<RecordViewers viewers={[{ ...ana, part: "constructor" }]} parts={parts} />);
    await user.click(trigger());
    expect(document.querySelector("[data-slot=record-viewers-about]")).toHaveTextContent(
      /^Reading$/,
    );
  });

  it("the button for nobody stays when only the window has lost the focus", () => {
    const { rerender } = render(<RecordViewers viewers={[ana]} />);
    act(() => trigger().focus());
    fireEvent.focusOut(trigger());
    rerender(<RecordViewers viewers={[]} />);
    expect(trigger()).toHaveFocus();
  });

  it("stays quiet and in place through a hundred updates in a row", async () => {
    vi.useFakeTimers();
    const draw = (step: number) => (
      <RecordViewers
        viewers={[me, ...(step % 2 ? [ana] : [{ ...ben, doing: "reading" as const }, ana])]}
        self="me"
        parts={parts}
        announce
        locale="en-US"
      />
    );
    const { rerender } = render(draw(0));
    act(() => trigger().focus());
    const button = trigger();
    for (let step = 1; step <= 100; step += 1) {
      rerender(draw(step));
      await passTime(16);
    }
    expect(trigger()).toBe(button);
    expect(button).toHaveFocus();
    expect(button).toHaveAccessibleName("Ben and Ana have this open");
    expect(said()).toBe("");
  });

  it("uses its words", () => {
    render(
      <RecordViewers
        viewers={[ana]}
        labels={{ open: (who) => `${who} hat das offen` }}
        locale="de-DE"
      />,
    );
    expect(screen.getByRole("button")).toHaveAccessibleName("Ana hat das offen");
  });

  it("says two writers, and two in a part, in the plural", () => {
    const two: Viewer[] = [ben, { ...ana, doing: "writing", part: "prices" }];
    const { container } = render(
      <RecordViewers viewers={two} locale="en-US">
        <RecordViewersHere part="prices" />
      </RecordViewers>,
    );
    expect(trigger()).toHaveAccessibleName("Ben and Ana have this open, Ben and Ana are writing");
    expect(container).toHaveTextContent("Ben and Ana are here, Ben and Ana are writing");
  });

  it("lists one id once", () => {
    render(<RecordViewers viewers={[ana, { ...ana, name: "Ana again" }]} locale="en-US" />);
    expect(trigger()).toHaveAccessibleName("Ana has this open");
  });

  it("keeps those who came later in their places too", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<RecordViewers viewers={[ana]} />);
    await user.click(trigger());
    rerender(<RecordViewers viewers={[ana, dov]} />);
    rerender(<RecordViewers viewers={[eve, dov, ana]} />);
    expect(rows()).toEqual(["Ana", "Dov", "Eve"]);
  });

  it("marks the faces and the entries, and writes reading", async () => {
    const user = userEvent.setup();
    render(<RecordViewers viewers={[ben, { ...cleo, idle: true }, ana]} />);
    const faces = document.querySelector("[data-slot=record-viewers-faces]") as HTMLElement;
    expect(faces).toHaveAttribute("aria-hidden", "true");
    const [first, second] = faces.querySelectorAll("[data-slot=record-viewers-face]");
    expect(first).toHaveAttribute("data-writing", "true");
    expect(first).not.toHaveAttribute("data-idle");
    expect(first?.querySelector("[data-slot=record-viewers-writing]")).not.toBeNull();
    expect(second).toHaveAttribute("data-idle", "true");
    expect(second).not.toHaveAttribute("data-writing");
    expect(second?.querySelector("[data-slot=record-viewers-writing]")).toBeNull();
    expect(document.querySelector("[data-slot=record-viewers-rest]")).toBeNull();
    await user.click(trigger());
    const list = screen.getByRole("dialog", { name: "Also here" });
    expect(list).toHaveTextContent("Reading");
    expect(list).not.toHaveTextContent("Came");
  });

  it("does not take moving into somebody's part for their beginning", async () => {
    vi.useFakeTimers();
    const draw = (part: string | undefined) => (
      <RecordViewers viewers={[{ ...me, part }, ben]} self="me" parts={parts} announce />
    );
    const { rerender } = render(draw(undefined));
    rerender(draw("prices"));
    await passTime(1000);
    expect(said()).toBe("");
  });

  it("keeps the app's own handlers and name", async () => {
    const user = userEvent.setup();
    const onFocus = vi.fn();
    const onKeyDown = vi.fn();
    render(
      <RecordViewers viewers={[ana]} aria-label="Who" onFocus={onFocus} onKeyDown={onKeyDown}>
        <RecordViewersHere part="address" aria-label="There" onFocus={onFocus} />
      </RecordViewers>,
    );
    await user.tab();
    await user.keyboard("a");
    expect(onFocus).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalled();
    expect(document.querySelector("[aria-label=Who]")).not.toBeNull();
    expect(document.querySelector("[aria-label=There]")).not.toBeNull();
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <RecordViewers viewers={[ana]} ref={ref} className="opacity-50" />,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(<RecordViewers viewers={[ana]} />)).toContain("Ana");
  });

  it("has no axe violations", async () => {
    render(
      <RecordViewers viewers={[ana, ben]} parts={parts}>
        <RecordViewersHere part="address" />
      </RecordViewers>,
    );
    await expectNoA11yViolations(document.body);
  });
});

describe("RecordViewersHere", () => {
  it("shows the ones who are in its part, taken from around it", () => {
    render(
      <RecordViewers viewers={[me, ana, ben]} self="me" parts={parts} locale="en-US">
        <RecordViewersHere part="prices" />
      </RecordViewers>,
    );
    const here = document.querySelector("[data-slot=record-viewers-here]");
    expect(here).toHaveTextContent("Ben is here, Ben is writing");
    expect(here).not.toHaveTextContent("Ana");
  });

  it("takes its own viewers, and draws nothing when nobody is in the part", () => {
    const { container, rerender } = render(
      <RecordViewersHere part="address" viewers={[ana, me]} self="me" locale="en-US" />,
    );
    expect(container).toHaveTextContent("Ana is here");
    expect(container).not.toHaveTextContent("Me is here");
    rerender(<RecordViewersHere part="prices" viewers={[ana]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
