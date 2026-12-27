import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Vote, type VoteProps, type VoteValue } from "./vote.js";

const root = () => document.querySelector("[data-slot=vote]") as HTMLElement;
const button = (name: string | RegExp = /^Vote for/) => screen.getByRole("button", { name });
const count = () => document.querySelector("[data-slot=vote-count]")?.textContent;
const spoken = () => document.querySelector("[data-slot=announcer]")?.textContent;
const isPressed = (name?: string) => button(name).getAttribute("aria-pressed") === "true";

/** A server that answers when the test says so. */
function server() {
  const calls: { value: VoteValue; yes: () => Promise<void>; no: () => Promise<void> }[] = [];
  const save = vi.fn(
    (value: VoteValue) =>
      new Promise<void>((resolve, reject) => {
        calls.push({
          value,
          yes: () => act(async () => resolve()),
          no: () => act(async () => reject(new Error("503"))),
        });
      }),
  );
  return { save, calls };
}

/** Holds the vote and its sum, as an app does. */
function Owner({ guest = false, ...props }: Partial<VoteProps> & { guest?: boolean }) {
  const [vote, setVote] = useState({ value: 0 as VoteValue, others: 41 });
  return (
    <>
      <Vote
        label="Vote for: shared calendar"
        locale="en-US"
        value={vote.value}
        count={vote.others + vote.value}
        onValueChange={(value) => {
          if (!guest) setVote({ ...vote, value });
        }}
        {...props}
      />
      <button type="button" onClick={() => setVote({ ...vote, others: vote.others + 10 })}>
        Ten others
      </button>
    </>
  );
}

const idea = { label: "Vote for: shared calendar", locale: "en-US" } as const;

describe("Vote", () => {
  it("is one toggle, named with what it is for and the sum", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <Vote {...idea} defaultCount={41} onValueChange={onValueChange} />,
    );
    expect(button()).toHaveAccessibleName("Vote for: shared calendar, 41 votes");
    expect(isPressed()).toBe(false);
    expect(root()).not.toHaveAttribute("role");
    fireEvent.click(button());
    expect(button()).toHaveAccessibleName("Vote for: shared calendar, 42 votes");
    expect(isPressed()).toBe(true);
    expect(count()).toBe("42");
    expect(root()).toHaveAttribute("data-value", "up");
    // Pressed again, it takes the vote back.
    fireEvent.click(button());
    expect(isPressed()).toBe(false);
    expect(count()).toBe("41");
    expect(root()).not.toHaveAttribute("data-value");
    await waitFor(() => expect(onValueChange.mock.calls).toEqual([[1], [0]]));
    await expectNoA11yViolations(container);
  });

  it("is a named group of two with down, and moves by two in one request", async () => {
    const { save, calls } = server();
    const { container } = render(<Vote {...idea} down defaultCount={41} onValueChange={save} />);
    expect(screen.getByRole("group")).toHaveAccessibleName("Vote for: shared calendar");
    expect(root()).toHaveTextContent("41 votes");
    fireEvent.click(button("Vote up"));
    expect(count()).toBe("42");
    await calls[0]?.yes();
    fireEvent.click(button("Vote down"));
    expect(count()).toBe("40");
    expect([isPressed("Vote up"), isPressed("Vote down")]).toEqual([false, true]);
    expect(root()).toHaveAttribute("data-value", "down");
    await calls[1]?.yes();
    expect(save.mock.calls).toEqual([[1], [-1]]);
    expect(count()).toBe("40");
    await expectNoA11yViolations(container);
  });

  it("sends one request at a time, and of quick presses only the last", async () => {
    const { save, calls } = server();
    render(<Vote {...idea} down defaultCount={0} onValueChange={save} />);
    for (const name of ["Vote up", "Vote down", "Vote up", "Vote down"]) {
      fireEvent.click(button(name));
    }
    expect(count()).toBe("−1");
    expect(save.mock.calls).toEqual([[1]]);
    await calls[0]?.yes();
    expect(save.mock.calls).toEqual([[1], [-1]]);
    await calls[1]?.yes();
    expect(count()).toBe("−1");
  });

  it("goes back when saving fails, and says so", async () => {
    const user = userEvent.setup();
    const { save, calls } = server();
    render(<Vote {...idea} down defaultValue={1} defaultCount={42} onValueChange={save} />);
    fireEvent.click(button("Vote down"));
    expect(count()).toBe("40");
    await calls[0]?.no();
    expect(count()).toBe("42");
    expect([isPressed("Vote up"), isPressed("Vote down")]).toEqual([true, false]);
    const note = await screen.findByRole("dialog");
    expect(note).toHaveAccessibleName("Your vote was not saved. Try again.");
    await waitFor(() => expect(spoken()).toBe("Your vote was not saved. Try again."));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    // The next one clears it.
    fireEvent.click(button("Vote down"));
    await calls[1]?.yes();
    expect(count()).toBe("40");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("says it in the words it is given, with what was thrown", async () => {
    const { save, calls } = server();
    const failed = (error: unknown) => `Nicht gespeichert (${(error as Error).message})`;
    render(<Vote {...idea} defaultCount={1} onValueChange={save} labels={{ failed }} />);
    fireEvent.click(button());
    await calls[0]?.no();
    expect(await screen.findByRole("dialog")).toHaveAccessibleName("Nicht gespeichert (503)");
  });

  it("counts a vote once when its owner holds the sum", async () => {
    render(<Owner />);
    fireEvent.click(button());
    expect(count()).toBe("42");
    fireEvent.click(screen.getByRole("button", { name: "Ten others" }));
    expect(count()).toBe("52");
    fireEvent.click(button());
    expect(count()).toBe("51");
    await act(async () => {});
    expect(count()).toBe("51");
  });

  it("goes back without a word when an owner who holds it says no", async () => {
    render(<Owner guest />);
    fireEvent.click(button());
    expect(count()).toBe("42");
    await waitFor(() => expect(count()).toBe("41"));
    expect(isPressed()).toBe(false);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("holds a saved vote until the server's sum has it, and counts it once then", async () => {
    const { save, calls } = server();
    const { rerender } = render(<Vote {...idea} count={41} onValueChange={save} />);
    fireEvent.click(button());
    await calls[0]?.yes();
    expect(count()).toBe("42");
    rerender(<Vote {...idea} count={42} onValueChange={save} />);
    expect(count()).toBe("42");
    expect(isPressed()).toBe(true);
    rerender(<Vote {...idea} count={57} onValueChange={save} />);
    fireEvent.click(button());
    expect(count()).toBe("56");
  });

  it("shows a reason instead of voting", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { container } = render(
      <Vote
        {...idea}
        down
        disabled
        defaultCount={41}
        reason="Sign in to vote"
        onValueChange={onValueChange}
      />,
    );
    await user.tab();
    expect(button("Vote up")).toHaveFocus();
    expect(button("Vote up")).not.toHaveAttribute("aria-pressed");
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("dialog")).toHaveAccessibleName("Sign in to vote");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(button("Vote up")).toHaveFocus());
    expect(onValueChange).not.toHaveBeenCalled();
    expect(count()).toBe("41");
    await expectNoA11yViolations(container);
  });

  it("keeps the vote to be seen where there is a reason against another", () => {
    render(<Vote {...idea} defaultValue={1} defaultCount={41} reason="Voting has ended" />);
    expect(isPressed()).toBe(true);
    expect(root()).toHaveAttribute("data-value", "up");
  });

  it("has no buttons when it is read-only, and tells the visitor's own vote", async () => {
    const { container, rerender } = render(<Vote {...idea} readOnly count={1234} value={1} />);
    expect(screen.queryByRole("button")).toBeNull();
    const text = () => document.querySelector("[data-slot=vote-text]")?.textContent;
    expect(text()).toBe("Vote for: shared calendar, 1,234 votes, you voted up");
    expect(count()).toBe("1.2K");
    await expectNoA11yViolations(container);
    rerender(<Vote {...idea} readOnly down count={-1} value={-1} />);
    expect(text()).toBe("Vote for: shared calendar, −1 vote, you voted down");
    expect(screen.queryByRole("group")).toBeNull();
    rerender(<Vote {...idea} readOnly count={0} />);
    expect(text()).toBe("Vote for: shared calendar, 0 votes");
  });

  it("can't be pressed while it is disabled", () => {
    const onValueChange = vi.fn();
    render(<Vote {...idea} down disabled defaultCount={3} onValueChange={onValueChange} />);
    expect(button("Vote up")).toBeDisabled();
    fireEvent.click(button("Vote down"));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(count()).toBe("3");
  });

  it("writes a long sum short, and tells the whole", () => {
    const { rerender } = render(<Vote {...idea} count={12_345} />);
    expect(count()).toBe("12K");
    // As it is seen, for whoever speaks to the computer.
    expect(button()).toHaveAccessibleName("Vote for: shared calendar, 12K votes");
    expect(button()).toHaveAccessibleDescription("12,345");
    rerender(<Vote {...idea} down count={-12_345} />);
    expect(count()).toBe("−12K");
    expect(root()).toHaveTextContent("−12,345 votes");
    rerender(<Vote {...idea} count={12_345} format={{ notation: "standard" }} />);
    expect(count()).toBe("12,345");
    expect(button()).not.toHaveAccessibleDescription();
    rerender(<Vote {...idea} down count={5} format={{ signDisplay: "exceptZero" }} />);
    expect(count()).toBe("+5");
  });

  it("keeps room for the sums a press can lead to", () => {
    const room = () => {
      const { more, less } = (document.querySelector("[data-slot=vote-count]") as HTMLElement)
        .dataset;
      return [less, more];
    };
    const { rerender } = render(<Vote {...idea} value={0} count={9} />);
    expect(room()).toEqual(["9", "10"]);
    rerender(<Vote {...idea} value={1} count={10} />);
    expect(room()).toEqual(["9", "10"]);
    rerender(<Vote {...idea} down value={-1} count={-1} />);
    expect(room()).toEqual(["−1", "1"]);
  });

  it("hides the sum until somebody has voted, or always", () => {
    const { rerender } = render(<Vote {...idea} defaultCount={41} hideCount="until-voted" />);
    expect(count()).toBe("•");
    expect(button()).toHaveAccessibleName(
      "Vote for: shared calendar, the votes show once you have voted",
    );
    fireEvent.click(button());
    expect(count()).toBe("42");
    expect(button()).toHaveAccessibleName("Vote for: shared calendar, 42 votes");
    fireEvent.click(button());
    expect(count()).toBe("•");
    rerender(<Vote {...idea} defaultCount={41} hideCount="always" />);
    expect(count()).toBeUndefined();
    expect(button()).toHaveAccessibleName("Vote for: shared calendar");
    // There is nothing left to sway.
    rerender(<Vote {...idea} count={41} hideCount="until-voted" readOnly />);
    expect(count()).toBe("41");
  });

  it.each([null, undefined, Number.NaN])("shows no number for %s", (count) => {
    const { container } = render(<Vote {...idea} count={count} />);
    expect(button()).toHaveAccessibleName("Vote for: shared calendar");
    fireEvent.click(button());
    expect(isPressed()).toBe(true);
    expect(container.textContent).not.toMatch(/\d|NaN/);
  });

  it("writes en-US on a server, whatever language it runs in", () => {
    expect(renderToString(<Vote label="Vote" count={-12_400} />)).toContain(">−12K<");
  });

  it("takes words of another language and its numbers", () => {
    render(
      <Vote
        label="Antwort von Ana"
        down
        locale="de-DE"
        count={12_345}
        labels={{ up: "Dafür", down: "Dagegen", votes: (_, written) => `${written} Stimmen` }}
      />,
    );
    expect(button("Dafür")).toBeInTheDocument();
    expect(button("Dagegen")).toBeInTheDocument();
    expect(root()).toHaveTextContent("12.345 Stimmen");
  });

  it("passes on its ref, its class and what else it is given", () => {
    const ref = createRef<HTMLElement>();
    render(<Vote {...idea} ref={ref} className="mt-2" id="idea-1" size="lg" variant="soft" />);
    expect(ref.current).toBe(root());
    expect(root()).toHaveClass("mt-2");
    expect(root()).toHaveAttribute("id", "idea-1");
    expect(root().dataset).toMatchObject({ layout: "stacked", size: "lg", variant: "soft" });
  });
});
