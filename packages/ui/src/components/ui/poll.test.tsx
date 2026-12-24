import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, forwardRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Poll, PollFooter, PollOption, PollOptions, type PollProps, PollQuestion } from "./poll.js";

const days = [
  { id: "wed", label: "Wednesday", votes: 1 },
  { id: "thu", label: "Thursday", votes: 1 },
  { id: "fri", label: "Friday", votes: 1 },
];

const Days = forwardRef<HTMLDivElement, Partial<PollProps>>(function Days(props, ref) {
  return (
    <Poll ref={ref} question="Which day suits you?" options={days} locale="en-US" {...props} />
  );
});

const vote = (name = "Vote") => screen.getByRole("button", { name });
const answer = (name: string, role: "radio" | "checkbox" = "radio") =>
  screen.getByRole(role, { name });
const results = () =>
  within(screen.getByRole("list", { name: "Which day suits you?" }))
    .getAllByRole("listitem")
    .map((item) => item.querySelector("[data-slot=poll-said]")?.textContent);
const facts = () => document.querySelector("[data-slot=poll-facts]");

/** A page that takes the vote into its own numbers. */
function Counted() {
  const [options, setOptions] = useState(days);
  return (
    <Days
      options={options}
      onVote={(ids) =>
        setOptions((all) =>
          all.map((one) => (ids.includes(one.id) ? { ...one, votes: one.votes + 1 } : one)),
        )
      }
    />
  );
}

describe("Poll", () => {
  afterEach(() => vi.useRealTimers());

  it("votes with its button and not with a choice", async () => {
    const onVote = vi.fn();
    const { container } = render(<Days onVote={onVote} />);
    expect(screen.getByRole("radiogroup", { name: "Which day suits you?" })).toBeInTheDocument();
    expect(vote()).toBeDisabled();
    await userEvent.click(answer("Thursday"));
    expect(onVote).not.toHaveBeenCalled();
    expect(results).toThrow();
    await expectNoA11yViolations(container);

    await userEvent.click(vote());
    expect(onVote).toHaveBeenCalledExactlyOnceWith(["thu"]);
    await waitFor(() =>
      expect(results()).toEqual([", 25%, 1 vote", ", 50%, 2 votes, your vote", ", 25%, 1 vote"]),
    );
    expect(facts()).toHaveTextContent("4 people");
    // The button that had the focus is gone.
    expect(screen.getByRole("list")).toHaveFocus();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Voted for Thursday"));
    await expectNoA11yViolations(container);
  });

  it("has shares that add up to 100 and marks every leading answer", () => {
    render(<Days closed />);
    expect(results()).toEqual([", 34%, 1 vote", ", 33%, 1 vote", ", 33%, 1 vote"]);
    expect(document.querySelectorAll("[data-leading]")).toHaveLength(3);
    expect(facts()).toHaveTextContent("3 people · Closed");
  });

  it("counts a vote once, also when the page counts it itself", async () => {
    render(<Counted />);
    await userEvent.click(answer("Friday"));
    await userEvent.click(vote());
    await waitFor(() => expect(facts()).toHaveTextContent("4 people"));
    expect(results()[2]).toBe(", 50%, 2 votes, your vote");
  });

  it("moves the vote when it is changed, and nobody is counted twice", async () => {
    const onVote = vi.fn();
    render(<Days onVote={onVote} />);
    await userEvent.click(answer("Friday"));
    await userEvent.click(vote());
    await userEvent.click(await screen.findByRole("button", { name: "Change my vote" }));
    expect(answer("Friday")).toBeChecked();
    expect(answer("Friday")).toHaveFocus();
    // The same again is no new vote.
    await userEvent.click(vote());
    expect(onVote).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole("button", { name: "Change my vote" }));
    await userEvent.click(answer("Wednesday"));
    await userEvent.click(vote());
    await waitFor(() =>
      expect(results()).toEqual([", 50%, 2 votes, your vote", ", 25%, 1 vote", ", 25%, 1 vote"]),
    );
    expect(facts()).toHaveTextContent("4 people");
  });

  it("takes shares of the people when several answers are allowed, up to a limit", async () => {
    render(<Days multiple={2} total={2} defaultValue={["wed"]} />);
    expect(results()).toEqual([", 50%, 1 vote, your vote", ", 50%, 1 vote", ", 50%, 1 vote"]);
    expect(facts()).toHaveTextContent("2 people");
    await userEvent.click(screen.getByRole("button", { name: "Change my vote" }));
    const group = screen.getByRole("group", { name: "Which day suits you?" });
    expect(group).toHaveAccessibleDescription("Choose up to 2");
    await userEvent.click(answer("Friday", "checkbox"));
    expect(answer("Thursday", "checkbox")).toHaveAttribute("aria-disabled", "true");
    expect(answer("Friday", "checkbox")).not.toHaveAttribute("aria-disabled", "true");
    expect(group).toHaveAccessibleDescription("That makes 2. Take one back to choose another.");
    await userEvent.click(vote());
    await waitFor(() => expect(results()[2]).toBe(", 100%, 2 votes, your vote"));
    expect(facts()).toHaveTextContent("2 people");
  });

  it("keeps the choice when a vote fails, and tries again", async () => {
    const onVote = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
    render(<Days onVote={onVote} />);
    await userEvent.click(answer("Thursday"));
    await userEvent.click(vote());
    expect(await screen.findByRole("alert")).toHaveTextContent("Your vote didn't get through.");
    expect(answer("Thursday")).toBeChecked();
    await userEvent.click(vote("Try again"));
    await waitFor(() => expect(results()[1]).toContain("your vote"));
    expect(onVote).toHaveBeenLastCalledWith(["thu"]);
  });

  it("closes at its time and shows the results, with a word", () => {
    vi.useFakeTimers({ now: new Date("2026-12-24T10:00:00Z") });
    render(<Days closesAt="2026-12-24T10:01:00Z" />);
    expect(facts()).toHaveTextContent("3 people · Closes in 1 minute");
    act(() => answer("Friday").focus());
    act(() => void vi.advanceTimersByTime(60_001));
    expect(results()).toHaveLength(3);
    expect(screen.getByRole("list")).toHaveFocus();
    act(() => void vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toHaveTextContent("Closed");
  });

  it("says nothing of a poll that had closed before, and knows it on the server", () => {
    vi.useFakeTimers({ now: new Date("2026-12-24T10:00:00Z") });
    const old = <Days closesAt="2026-12-23T10:00:00Z" now="2026-12-24T10:00:00Z" />;
    expect(renderToString(old)).toContain("Closed");
    render(old);
    act(() => void vi.advanceTimersByTime(1000));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(results()).toHaveLength(3);
  });

  it("says that nobody has voted in place of a row of 0%", () => {
    render(<Days closed options={days.map((day) => ({ ...day, votes: 0 }))} />);
    expect(facts()).toHaveTextContent("No votes yet");
    expect(screen.queryByText("0%")).toBeNull();
    expect(document.querySelector("[data-leading]")).toBeNull();
  });

  it("keeps the results back until it closes, or shows them all the time", () => {
    const { rerender } = render(<Days results="after-closing" defaultValue={["thu"]} />);
    expect(facts()).toHaveTextContent("Results when the poll closes");
    expect(results()).toEqual([undefined, ", your vote", undefined]);
    rerender(<Days results="after-closing" defaultValue={["thu"]} closed />);
    expect(results()[1]).toBe(", 33%, 1 vote, your vote");
    rerender(<Days key="always" results="always" />);
    expect(answer("Thursday")).toHaveAccessibleDescription(", 33%, 1 vote");
  });

  it("follows a value from outside and tells of a new one", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Days value={[]} onValueChange={onValueChange} />);
    await userEvent.click(answer("Thursday"));
    await userEvent.click(vote());
    await waitFor(() => expect(onValueChange).toHaveBeenCalledExactlyOnceWith(["thu"]));
    rerender(<Days value={["fri"]} canChange={false} />);
    expect(results()[2]).toContain("your vote");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("takes an answer of one's own, and chooses one that is there already", async () => {
    const onAddOption = vi.fn();
    render(<Days onAddOption={onAddOption} />);
    const field = screen.getByRole("textbox", { name: "Another answer" });
    await userEvent.type(field, " saturday {Enter}");
    expect(onAddOption).toHaveBeenCalledExactlyOnceWith("saturday");
    await waitFor(() => expect(field).toHaveValue(""));
    await userEvent.type(field, "friday{Enter}");
    expect(onAddOption).toHaveBeenCalledOnce();
    expect(answer("Friday")).toBeChecked();
  });

  it("keeps an answer of one's own that didn't get through, and says so", async () => {
    const onAddOption = vi.fn().mockRejectedValueOnce(new Error("offline"));
    render(<Days onAddOption={onAddOption} />);
    const field = screen.getByRole("textbox", { name: "Another answer" });
    await userEvent.type(field, "Saturday{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent("Your answer didn't get through.");
    expect(field).toHaveValue("Saturday");
    await userEvent.type(field, "s");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("forgets a marked answer that is taken away", async () => {
    const onVote = vi.fn();
    const { rerender } = render(<Days multiple={1} onVote={onVote} />);
    await userEvent.click(answer("Friday", "checkbox"));
    rerender(<Days multiple={1} onVote={onVote} options={days.slice(0, 2)} />);
    expect(vote()).toBeDisabled();
    await userEvent.click(answer("Thursday", "checkbox"));
    await userEvent.click(vote());
    expect(onVote).toHaveBeenCalledExactlyOnceWith(["thu"]);
  });

  it("can't be voted in while disabled", () => {
    render(<Days disabled defaultValue={[]} />);
    expect(vote()).toBeDisabled();
    expect(answer("Friday")).toHaveAttribute("aria-disabled", "true");
  });

  it("is made of parts, forwards refs, merges className last and speaks another language", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Days ref={ref} className="gap-8" closed labels={{ closed: "Beendet" }}>
        <PollQuestion render={<h3 />}>Which day suits you?</PollQuestion>
        <PollOptions>
          <PollOption value="fri">Friday evening</PollOption>
          <PollOption value="gone" />
        </PollOptions>
        <PollFooter>Asked by Mina</PollFooter>
      </Days>,
    );
    expect(ref.current).toHaveClass("gap-8");
    expect(ref.current).not.toHaveClass("gap-3");
    expect(screen.getByRole("heading", { level: 3 })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByText("Friday evening")).toBeInTheDocument();
    expect(facts()).toHaveTextContent("Beendet");
    expect(screen.getByText("Asked by Mina")).toBeInTheDocument();
  });
});
