import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  ReactionAdd,
  ReactionButton,
  type ReactionItem,
  Reactions,
  type ReactionsProps,
} from "./reactions.js";

const items: ReactionItem[] = [
  { id: "like", count: 3 },
  { id: "love", count: 5, mine: true, people: ["Ana Silva"] },
  { id: "party", symbol: "🎉", name: "Party", count: 1 },
];
const label = "Reactions to the photo";

function Row(props: Partial<ReactionsProps>) {
  return <Reactions label={label} items={items} onToggle={() => {}} locale="en-US" {...props} />;
}
const names = () =>
  within(screen.getByRole("group", { name: label }))
    .getAllByRole("button")
    .map((button) => button.getAttribute("aria-label"));
const reaction = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name}, `) });
const hover = () => fireEvent.pointerEnter(screen.getByRole("group", { name: label }));

/** A server that answers when it is told to. */
function server() {
  const answers: { resolve: () => void; reject: (error: Error) => void }[] = [];
  const onToggle = vi.fn(
    (_id: string, _mine: boolean) =>
      new Promise<void>((resolve, reject) => answers.push({ resolve, reject })),
  );
  const answer = (index: number, how: "resolve" | "reject" = "resolve") =>
    act(async () => answers[index]?.[how](new Error("No connection")));
  return { onToggle, answer };
}

function Owner() {
  const [mine, setMine] = useState(false);
  return (
    <Row
      items={[{ id: "like", count: mine ? 4 : 3, mine }]}
      onToggle={(_, next) => setMine(next)}
    />
  );
}

describe("Reactions", () => {
  it("names each button by its word and its count, and says which are the visitor's", () => {
    render(<Row className="mine" data-extra="" />);
    expect(names()).toEqual(["Like, 3", "Love, 5", "Party, 1", "Add a reaction"]);
    expect(reaction("Love")).toHaveAttribute("aria-pressed", "true");
    expect(reaction("Like")).toHaveAttribute("aria-pressed", "false");
    expect(reaction("Party")).toHaveTextContent("🎉1");
    expect(screen.getByText("🎉")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("group")).toHaveClass("mine");
    expect(screen.getByRole("group")).toHaveAttribute("data-extra");
  });

  it("counts a press at once, and tells the app", async () => {
    const { onToggle } = server();
    render(<Row onToggle={onToggle} />);
    await userEvent.click(reaction("Like"));
    expect(names()[0]).toBe("Like, 4");
    expect(reaction("Like")).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(reaction("Love"));
    expect(names()[1]).toBe("Love, 4");
    expect(onToggle.mock.calls).toEqual([["like", true]]);
  });

  it("sends one request for on, off, on", async () => {
    const { onToggle, answer } = server();
    render(<Row onToggle={onToggle} />);
    for (let press = 0; press < 3; press += 1) fireEvent.click(reaction("Like"));
    await answer(0);
    expect(onToggle.mock.calls).toEqual([["like", true]]);
    expect(names()[0]).toBe("Like, 4");
  });

  it("goes back when it can't be saved, and says so", async () => {
    const { onToggle, answer } = server();
    render(<Row onToggle={onToggle} />);
    fireEvent.click(reaction("Like"));
    await answer(0, "reject");
    expect(names()[0]).toBe("Like, 3");
    expect(await screen.findByText("Like was not saved")).toBeInTheDocument();
  });

  it("doesn't send a refused one again with the next, and keeps the next", async () => {
    const { onToggle, answer } = server();
    render(<Row onToggle={onToggle} />);
    fireEvent.click(reaction("Like"));
    fireEvent.click(reaction("Party"));
    await answer(0, "reject");
    await answer(1);
    expect(onToggle.mock.calls).toEqual([
      ["like", true],
      ["party", true],
    ]);
    expect(names().slice(0, 3)).toEqual(["Like, 3", "Love, 5", "Party, 2"]);
  });

  it("counts right when the app takes the change into its items", async () => {
    render(<Owner />);
    await userEvent.click(reaction("Like"));
    expect(names()[0]).toBe("Like, 4");
    await userEvent.click(reaction("Like"));
    expect(names()[0]).toBe("Like, 3");
  });

  it("keeps a reaction at 0 until the pointer has left", async () => {
    render(<Row items={[{ id: "like", count: 1, mine: true }, ...items.slice(1)]} />);
    hover();
    fireEvent.click(reaction("Like"));
    expect(names()[0]).toBe("Like, 0");
    fireEvent.pointerLeave(screen.getByRole("group"), { pointerType: "mouse" });
    expect(names()[0]).toBe("Love, 5");
  });

  it("keeps it while the keyboard is in the row, too", async () => {
    render(<Row items={[{ id: "like", count: 1, mine: true }, ...items.slice(1)]} />);
    const user = userEvent.setup();
    await user.tab();
    expect(reaction("Like")).toHaveFocus();
    await user.keyboard(" ");
    expect(reaction("Like")).toHaveFocus();
    expect(names()[0]).toBe("Like, 0");
    act(() => reaction("Like").blur());
    expect(names()[0]).toBe("Love, 5");
  });

  it("keeps the order in which they came, whatever the counts are", () => {
    const { rerender } = render(<Row />);
    rerender(
      <Row
        items={[
          { id: "party", symbol: "🎉", name: "Party", count: 9 },
          ...items.slice(0, 2),
          { id: "wow", count: 2 },
        ]}
      />,
    );
    expect(names()).toEqual(["Like, 3", "Love, 5", "Party, 9", "Wow, 2", "Add a reaction"]);
  });

  it("takes the last one away with `single`, in the same call", async () => {
    const onToggle = vi.fn();
    render(<Row single onToggle={onToggle} />);
    await userEvent.click(reaction("Like"));
    expect(names().slice(0, 2)).toEqual(["Like, 4", "Love, 4"]);
    expect(onToggle.mock.calls).toEqual([["like", true]]);
  });

  it("writes large counts short, and calls them as they are written", () => {
    render(<Row items={[{ id: "like", count: 1234 }]} />);
    expect(reaction("Like")).toHaveTextContent("1.2K");
    expect(names()[0]).toBe("Like, 1.2K");
  });

  it("describes a reaction by who chose it", () => {
    render(<Row />);
    expect(reaction("Love")).toHaveAccessibleDescription("You, Ana Silva and 3 others");
    expect(reaction("Like")).not.toHaveAccessibleDescription();
  });

  it("writes how many others there are as the visitor's language does", () => {
    render(<Row items={[{ id: "love", count: 1204, people: ["Ana Silva"] }]} />);
    expect(reaction("Love")).toHaveAccessibleDescription("Ana Silva and 1,203 others");
  });

  it("gives the words the number itself, for languages with several plurals", () => {
    const summary = vi.fn((total: number, format: (value: number) => string) => {
      return `${format(total)} (${new Intl.PluralRules("pl").select(total)})`;
    });
    render(<Row variant="summary" items={[{ id: "like", count: 1204 }]} labels={{ summary }} />);
    expect(screen.getByRole("button", { name: "1.2K (few)" })).toBeInTheDocument();
  });

  it.each(["pill", "plain"] as const)("marks one's own with a line, too: %s", (variant) => {
    render(<Row variant={variant} />);
    const line = "border-(color:--glowyx-reactions-fill,--theme(--color-primary))";
    expect(reaction("Love")).toHaveClass(line);
    expect(reaction("Like")).not.toHaveClass(line);
  });

  it("has no buttons without onToggle, and is not there when nobody has reacted", () => {
    const { rerender } = render(<Row onToggle={undefined} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("Love, 5, You, Ana Silva and 3 others")).toBeInTheDocument();
    rerender(<Row onToggle={undefined} items={[]} />);
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    rerender(<Row items={[]} />);
    expect(names()).toEqual(["Add a reaction"]);
  });

  it("does nothing while it is disabled", async () => {
    const onToggle = vi.fn();
    render(<Row disabled onToggle={onToggle} />);
    for (const button of screen.getAllByRole("button")) expect(button).toBeDisabled();
  });

  it("hides those beyond max behind a button, and moves the focus to the first of them", async () => {
    render(<Row max={1} />);
    expect(names()).toEqual(["Like, 3", "Show 2 more", "Add a reaction"]);
    // From right to left a page would write "2+".
    expect(screen.getByText("+2")).toHaveAttribute("dir", "ltr");
    await userEvent.click(screen.getByRole("button", { name: "Show 2 more" }));
    expect(names()).toHaveLength(4);
    expect(reaction("Love")).toHaveFocus();
  });

  it("sums up, with a list behind a button", async () => {
    render(<Row variant="summary" />);
    await userEvent.click(screen.getByRole("button", { name: "9 reactions" }));
    const list = await screen.findByRole("list");
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["LoveYou, Ana Silva and 3 others5", "Like3", "🎉Party1"]);
  });
});

describe("the picker", () => {
  it("adds a reaction, closes, and gives the focus back", async () => {
    const onToggle = vi.fn();
    render(<Row onToggle={onToggle} />);
    const add = screen.getByRole("button", { name: "Add a reaction" });
    await userEvent.click(add);
    const picker = await screen.findByRole("dialog", { name: "Add a reaction" });
    expect(within(picker).getByRole("button", { name: "Love" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await userEvent.click(within(picker).getByRole("button", { name: "Wow" }));
    expect(onToggle.mock.calls).toEqual([["wow", true]]);
    expect(names()).toEqual(["Like, 3", "Love, 5", "Party, 1", "Wow, 1", "Add a reaction"]);
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(add).toHaveFocus();
  });

  it("takes one's own away again", async () => {
    const onToggle = vi.fn();
    render(<Row onToggle={onToggle} />);
    await userEvent.click(screen.getByRole("button", { name: "Add a reaction" }));
    await userEvent.click(await screen.findByRole("button", { name: "Love" }));
    expect(onToggle.mock.calls).toEqual([["love", false]]);
  });

  it("shows what was chosen when it stood behind the button for the rest", async () => {
    render(<Row max={1} />);
    await userEvent.click(screen.getByRole("button", { name: "Add a reaction" }));
    await userEvent.click(await screen.findByRole("button", { name: "Love" }));
    expect(names()).toContain("Love, 4");
  });

  it("shows the symbol of a picker of one's own, before the app knows it", async () => {
    render(
      <Row
        renderPicker={(choose) => (
          <button type="button" onClick={() => choose({ id: "cat", symbol: "🐈", name: "Cat" })}>
            Take the cat
          </button>
        )}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Add a reaction" }));
    await userEvent.click(await screen.findByRole("button", { name: "Take the cat" }));
    expect(reaction("Cat")).toHaveTextContent("🐈1");
  });

  it("works on its own", async () => {
    const onToggle = vi.fn();
    render(<ReactionAdd single value={["like"]} onToggle={onToggle} label="React" />);
    await userEvent.click(screen.getByRole("button", { name: "React" }));
    await userEvent.click(await screen.findByRole("button", { name: "Sad" }));
    expect(onToggle).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: "sad" }), true);
  });
});

describe("ReactionButton", () => {
  it("shows the names after a long press, which is no press", () => {
    vi.useFakeTimers();
    const onPressedChange = vi.fn();
    render(
      <ReactionButton
        {...{ symbol: "👍", name: "Like", count: 2, people: ["Ana Silva", "Ben Okoro"] }}
        onPressedChange={onPressedChange}
      />,
    );
    const button = reaction("Like");
    fireEvent.pointerDown(button, { pointerType: "touch" });
    act(() => void vi.advanceTimersByTime(500));
    expect(screen.getAllByText("Ana Silva and Ben Okoro")).toHaveLength(2);
    fireEvent.pointerUp(button, { pointerType: "touch" });
    fireEvent.click(button, { detail: 1 });
    expect(onPressedChange).not.toHaveBeenCalled();
    fireEvent.click(button, { detail: 1 });
    expect(onPressedChange).toHaveBeenCalledWith(true);
    vi.useRealTimers();
  });

  it("hides the names again when a finger touches something else", () => {
    vi.useFakeTimers();
    render(<ReactionButton symbol="👍" name="Like" count={1} people={["Ana Silva"]} />);
    const names = () => document.querySelector("[data-slot=tooltip-content][data-open]");
    const button = reaction("Like");
    fireEvent.pointerDown(button, { pointerType: "touch" });
    act(() => void vi.advanceTimersByTime(500));
    fireEvent.pointerUp(button, { pointerType: "touch" });
    expect(names()).not.toBeNull();
    fireEvent.pointerDown(document.body, { pointerType: "touch" });
    expect(names()).toBeNull();
    vi.useRealTimers();
  });
});
