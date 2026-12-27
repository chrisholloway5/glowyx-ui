import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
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
    expect(list).toHaveTextContent("Since");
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
    screen.getByRole("button", { name: "Go to Address" }).focus();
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
    screen.getByRole("button", { name: "Go to Address" }).focus();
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
    await passTime(10_000);
    rerender(draw([quiet, { ...ben, part: "prices" }, { ...cleo, doing: "writing" }]));
    await passTime(600);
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
    expect(list).not.toHaveTextContent("Since");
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
