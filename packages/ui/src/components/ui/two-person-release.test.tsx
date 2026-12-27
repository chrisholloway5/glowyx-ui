import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type ReleaseChange, TwoPersonRelease } from "./two-person-release.js";

const change: ReleaseChange = {
  id: "1",
  title: "Raise the price",
  maker: { id: "mara", name: "Mara" },
  at: "2026-05-02T09:00:00Z",
  fields: [
    { name: "price", label: "Price", before: "12", after: "14" },
    { name: "note", label: "Note", before: "", after: null },
  ],
};
const props = {
  change,
  self: "ben",
  locale: "en-US",
  timeZone: "UTC",
  onRelease: vi.fn(),
  onRefuse: vi.fn(),
} as const;
const button = (name: string) => screen.getByRole("button", { name });
const release = () => button("Release Raise the price");
const state = () => document.querySelector<HTMLElement>("[data-slot=two-person-release-state]");
const spoken = () =>
  screen
    .getAllByRole("status")
    .map((region) => region.textContent)
    .join("");
/** A change that runs out ten seconds after the clock starts. */
const short = { ...change, expiresAt: "2026-05-02T10:00:10Z" };
const startClock = () => {
  vi.useFakeTimers();
  vi.setSystemTime("2026-05-02T10:00:00Z");
};

afterEach(() => {
  vi.useRealTimers();
});

describe("TwoPersonRelease", () => {
  it("is a section named by the title, with Before and After as heads", () => {
    render(<TwoPersonRelease {...props} />);
    expect(screen.getByRole("region", { name: "Raise the price" })).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "What changes" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((head) => head.textContent),
    ).toEqual(["Field", "Before", "After"]);
    const [first] = within(screen.getByRole("list", { name: "What changes" })).getAllByRole(
      "listitem",
    );
    expect(first).toHaveTextContent("PriceBefore: 12After: 14");
  });

  it("writes empty for an empty value, in the table and in the list", () => {
    render(<TwoPersonRelease {...props} />);
    expect(screen.getAllByText("empty")).toHaveLength(4);
  });

  it("has no empty table when the change is shown below", () => {
    render(
      <TwoPersonRelease {...props} change={{ ...change, fields: [] }}>
        A diff
      </TwoPersonRelease>,
    );
    expect(screen.getByText("A diff")).toBeVisible();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("draws the maker's picture, or their letters", () => {
    const maker = { id: "mara", name: "Mara Holt", src: "/mara.png" };
    const { container } = render(<TwoPersonRelease {...props} change={{ ...change, maker }} />);
    expect(container.querySelector("[data-slot=avatar]")).toHaveTextContent("MH");
  });

  it("shows only the buttons the app has given a handler", () => {
    const { rerender } = render(<TwoPersonRelease {...props} onRefuse={undefined} />);
    expect(release()).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Refuse/ })).not.toBeInTheDocument();
    rerender(<TwoPersonRelease {...props} onRefuse={undefined} onRelease={undefined} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByText("Waiting for somebody who may release it.")).not.toBeInTheDocument();
  });

  it("shows the maker no Release, not even disabled, and says why", () => {
    render(<TwoPersonRelease {...props} self="mara" onWithdraw={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /Release|Refuse/ })).not.toBeInTheDocument();
    expect(
      screen.getByText("You made this change, so somebody else has to release it."),
    ).toBeVisible();
    expect(button("Withdraw Raise the price")).toBeInTheDocument();
  });

  it("says that somebody who may has to release it, to one who may not", () => {
    render(<TwoPersonRelease {...props} canRelease={false} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("Waiting for somebody who may release it.")).toBeVisible();
  });

  it("releases once for two presses, with the note", async () => {
    const onRelease = vi.fn(() => new Promise<void>(() => {}));
    render(<TwoPersonRelease {...props} onRelease={onRelease} />);
    await userEvent.click(button("Add a note"));
    await userEvent.type(screen.getByRole("textbox", { name: "Note" }), "From June");
    await userEvent.click(release());
    await userEvent.click(release());
    expect(onRelease).toHaveBeenCalledTimes(1);
    expect(onRelease).toHaveBeenCalledWith("From June");
  });

  it("no longer waits once it was released here, before the app says so", async () => {
    const { rerender } = render(<TwoPersonRelease {...props} />);
    await userEvent.click(release());
    expect(state()).toHaveTextContent(/^Released$/);
    expect(state()).toHaveFocus();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    rerender(
      <TwoPersonRelease
        {...props}
        state="released"
        decidedBy={{ name: "Ben", at: "2026-05-03T09:00:00Z" }}
      />,
    );
    expect(state()).toHaveTextContent("Released, by Ben");
    expect(state()).toHaveFocus();
    // The app took it back: it waits again.
    rerender(<TwoPersonRelease {...props} />);
    expect(release()).toBeVisible();
  });

  it("doesn't say twice what the focus is on", async () => {
    vi.useFakeTimers();
    render(<TwoPersonRelease {...props} />);
    act(() => release().focus());
    await act(async () => fireEvent.click(release()));
    expect(state()).toHaveFocus();
    act(() => vi.advanceTimersByTime(600));
    expect(spoken()).toBe("");
  });

  it("says nothing of another change that has its own state", () => {
    vi.useFakeTimers();
    const { rerender } = render(<TwoPersonRelease {...props} />);
    rerender(<TwoPersonRelease {...props} change={{ ...change, id: "2" }} state="refused" />);
    act(() => vi.advanceTimersByTime(600));
    expect(spoken()).toBe("");
  });

  it("says a new state to somebody whose focus isn't on it, and nothing at first", async () => {
    vi.useFakeTimers();
    const { rerender } = render(<TwoPersonRelease {...props} />);
    act(() => vi.advanceTimersByTime(1000));
    expect(spoken()).toBe("");
    rerender(<TwoPersonRelease {...props} state="refused" />);
    act(() => vi.advanceTimersByTime(600));
    expect(spoken()).toBe("Refused: Raise the price");
  });

  it("doesn't say that a change ran out before the page was opened", async () => {
    vi.useFakeTimers();
    vi.setSystemTime("2026-05-02T11:00:00Z");
    const page = <TwoPersonRelease {...props} change={short} />;
    const container = document.createElement("div");
    container.innerHTML = renderToString(page);
    document.body.append(container);
    render(page, { container, hydrate: true });
    expect(state()).toHaveTextContent("Ran out");
    act(() => vi.advanceTimersByTime(600));
    expect(spoken()).toBe("");
  });

  it("has words for another language, those of the box too", async () => {
    render(
      <TwoPersonRelease
        {...props}
        labels={{ refuse: "Ablehnen", reasonMissing: "Bitte begründen." }}
        decisionLabels={{ send: "Senden", reason: "Grund" }}
      />,
    );
    await userEvent.click(button("Ablehnen Raise the price"));
    await userEvent.click(button("Ablehnen Raise the price: Senden"));
    expect(screen.getByRole("textbox", { name: "Grund" })).toBeVisible();
    expect(screen.getByText("Bitte begründen.")).toBeVisible();
  });

  it("has its own words when the server gives none", async () => {
    render(
      <TwoPersonRelease
        {...props}
        labels={{ failed: "Ging nicht." }}
        onRelease={() => Promise.reject(new Error())}
      />,
    );
    await userEvent.click(release());
    expect(screen.getByRole("alert")).toHaveTextContent("Ging nicht.");
  });

  it("asks a reason to refuse", async () => {
    const onRefuse = vi.fn();
    render(<TwoPersonRelease {...props} onRefuse={onRefuse} />);
    await userEvent.click(button("Refuse Raise the price"));
    await userEvent.click(button("Refuse Raise the price: Send"));
    expect(onRefuse).not.toHaveBeenCalled();
    expect(screen.getByText("Write a reason.")).toBeVisible();
    await userEvent.type(screen.getByRole("textbox", { name: "Reason" }), "Too much");
    await userEvent.click(button("Refuse Raise the price: Send"));
    expect(onRefuse).toHaveBeenCalledWith("Too much");
  });

  it("lets the maker withdraw, and shows why it failed", async () => {
    const onWithdraw = vi.fn(() => Promise.reject(new Error("Already released.")));
    const { rerender } = render(
      <TwoPersonRelease {...props} self="mara" onWithdraw={onWithdraw} />,
    );
    await userEvent.click(button("Withdraw Raise the price"));
    expect(screen.getByRole("alert")).toHaveTextContent("Already released.");
    expect(button("Withdraw Raise the price")).toHaveFocus();
    // It is about this change, not the next one.
    rerender(
      <TwoPersonRelease
        {...props}
        self="mara"
        onWithdraw={onWithdraw}
        change={{ ...change, id: "2" }}
      />,
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("has words of its own when it can't be withdrawn and gives no reason", async () => {
    render(<TwoPersonRelease {...props} self="mara" onWithdraw={() => Promise.reject()} />);
    await userEvent.click(button("Withdraw Raise the price"));
    expect(screen.getByRole("alert")).toHaveTextContent("That didn’t work. Try again.");
  });

  it("says that it is withdrawn, and gives the focus to the state", async () => {
    render(<TwoPersonRelease {...props} self="mara" onWithdraw={() => Promise.resolve()} />);
    await userEvent.click(button("Withdraw Raise the price"));
    expect(state()).toHaveTextContent(/^Withdrawn$/);
    expect(state()).toHaveFocus();
  });

  it.each([
    ["released", "Released"],
    ["refused", "Refused"],
    ["withdrawn", "Withdrawn"],
    ["expired", "Ran out"],
  ] as const)("says the state %s with a word, and has no buttons", (name, word) => {
    render(
      <TwoPersonRelease
        {...props}
        state={name}
        decidedBy={{ name: "Cleo", at: "2026-05-03T09:00:00Z", note: "Fine." }}
      />,
    );
    expect(state()).toHaveTextContent(`${word}, by Cleo`);
    expect(screen.getByText("Fine.")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("drops the buttons when it runs out, and hands the focus to the state line", () => {
    startClock();
    render(<TwoPersonRelease {...props} change={short} />);
    act(() => release().focus());
    act(() => vi.advanceTimersByTime(11_000));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(state()).toHaveTextContent("Ran out");
    expect(state()).toHaveFocus();
  });

  it("leaves the focus alone when it runs out after somebody has left", async () => {
    startClock();
    render(<TwoPersonRelease {...props} change={short} />);
    act(() => release().focus());
    await act(async () => release().blur());
    act(() => vi.advanceTimersByTime(11_000));
    expect(state()).toHaveTextContent("Ran out");
    expect(state()).not.toHaveFocus();
  });

  it("doesn't run out while it is being withdrawn", () => {
    startClock();
    render(
      <TwoPersonRelease
        {...props}
        self="mara"
        change={short}
        onWithdraw={() => new Promise(() => {})}
      />,
    );
    fireEvent.click(button("Withdraw Raise the price"));
    act(() => vi.advanceTimersByTime(11_000));
    expect(state()).toHaveTextContent("Waiting for a second person");
    expect(button("Withdraw Raise the price")).toHaveAttribute("aria-busy", "true");
  });

  it("keeps the buttons while a press is on its way when the time runs out", async () => {
    startClock();
    let fail!: (error: Error) => void;
    render(
      <TwoPersonRelease
        {...props}
        change={short}
        onRelease={() => new Promise<void>((_, reject) => (fail = reject))}
      />,
    );
    fireEvent.click(release());
    act(() => vi.advanceTimersByTime(11_000));
    expect(release()).toHaveAttribute("aria-busy", "true");
    await act(async () => fail(new Error("Too late.")));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(state()).toHaveTextContent("Ran out");
  });

  it("begins anew for another change", async () => {
    const { rerender } = render(<TwoPersonRelease {...props} />);
    await userEvent.click(button("Refuse Raise the price"));
    rerender(<TwoPersonRelease {...props} change={{ ...change, id: "2" }} />);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByText("Raise the price").closest("div")).toHaveFocus();
  });

  it("doesn't take a late answer about one change for the next", async () => {
    const ends: (() => void)[] = [];
    const onRelease = () => new Promise<void>((done) => ends.push(done));
    const { rerender } = render(<TwoPersonRelease {...props} onRelease={onRelease} />);
    await userEvent.click(release());
    rerender(<TwoPersonRelease {...props} onRelease={onRelease} change={{ ...change, id: "2" }} />);
    expect(release()).not.toHaveAttribute("aria-busy");
    await userEvent.click(release());
    await act(async () => ends[1]?.());
    expect(state()).toHaveTextContent("Released");
    await act(async () => ends[0]?.());
    expect(state()).toHaveTextContent("Released");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(<TwoPersonRelease ref={ref} {...props} className="opacity-50" />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(<TwoPersonRelease {...props} />)).toContain("Raise the price");
  });

  it("has no axe violations", async () => {
    render(<TwoPersonRelease {...props} />);
    await expectNoA11yViolations(document.body);
  });
});
