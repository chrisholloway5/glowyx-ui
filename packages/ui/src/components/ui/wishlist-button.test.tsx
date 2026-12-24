import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentPropsWithoutRef, createRef, forwardRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { WishlistButton, WishlistMenu, type WishlistMenuProps } from "./wishlist-button.js";

const heart = () => screen.getByRole("button", { name: /^Saved? Linen shirt/ });
const isSaved = () => heart().getAttribute("aria-pressed") === "true";
const spoken = () => document.querySelector("[data-slot=announcer]")?.textContent;

/** A server that answers when the test says so. */
function server() {
  const calls: { saved: boolean; yes: () => void; no: (reason?: unknown) => void }[] = [];
  const save = vi.fn(
    (saved: boolean) =>
      new Promise<void>((yes, no) => {
        calls.push({ saved, yes, no });
      }),
  );
  return { save, calls };
}

afterEach(() => vi.useRealTimers());

/** Holds the value, and has guests sign in first. */
function Owner({ guest }: { guest: boolean }) {
  const [saved, setSaved] = useState(false);
  return (
    <WishlistButton
      itemName="Linen shirt"
      saved={saved}
      onSavedChange={(next) => {
        if (!guest) setSaved(next);
      }}
    />
  );
}

describe("WishlistButton", () => {
  it("keeps its name and changes aria-pressed", async () => {
    const onSavedChange = vi.fn();
    const { container } = render(
      <WishlistButton itemName="Linen shirt" onSavedChange={onSavedChange} />,
    );
    expect(heart()).toHaveAccessibleName("Save Linen shirt");
    expect(isSaved()).toBe(false);
    fireEvent.click(heart());
    expect(heart()).toHaveAccessibleName("Save Linen shirt");
    expect(isSaved()).toBe(true);
    fireEvent.click(heart());
    expect(isSaved()).toBe(false);
    expect(onSavedChange.mock.calls).toEqual([[true], [false]]);
    await expectNoA11yViolations(container);
  });

  it("begins its name with the word that is seen", () => {
    render(<WishlistButton itemName="Linen shirt" shape="label" />);
    const seen = () => heart().querySelector("[data-slot=wishlist-button-word]:not(.invisible)");
    expect(seen()).toHaveTextContent("Save");
    expect(heart()).toHaveAccessibleName("Save Linen shirt");
    fireEvent.click(heart());
    expect(seen()).toHaveTextContent("Saved");
    expect(heart()).toHaveAccessibleName("Saved Linen shirt");
    expect(isSaved()).toBe(true);
  });

  it("goes back and says so when saving fails", async () => {
    const { save, calls } = server();
    render(<WishlistButton itemName="Linen shirt" onSavedChange={save} />);
    fireEvent.click(heart());
    expect(isSaved()).toBe(true);
    await act(async () => calls[0]?.no(new Error("offline")));
    expect(isSaved()).toBe(false);
    // The same words are in the region that says them aloud.
    expect(await screen.findByText("Not saved. Try again.", { selector: "p *" })).toBeVisible();
    await waitFor(() => expect(spoken()).toBe("Not saved. Try again."));
    // The next press takes the message away.
    fireEvent.click(heart());
    expect(screen.queryByText("Not saved. Try again.", { selector: "p *" })).toBeNull();
    await act(async () => calls[1]?.yes());
    expect(isSaved()).toBe(true);
  });

  it("says in the owner's words why it couldn't be taken off", async () => {
    render(
      <WishlistButton
        itemName="Linen shirt"
        defaultSaved
        onSavedChange={() => Promise.reject(new Error("You are offline."))}
        labels={{ removeError: (error) => (error as Error).message }}
      />,
    );
    fireEvent.click(heart());
    expect(await screen.findByText("You are offline.", { selector: "p *" })).toBeVisible();
    expect(isSaved()).toBe(true);
  });

  it("sends one change for on, off, on", async () => {
    const { save, calls } = server();
    render(<WishlistButton itemName="Linen shirt" onSavedChange={save} />);
    for (let i = 0; i < 3; i++) fireEvent.click(heart());
    await act(async () => calls[0]?.yes());
    expect(save.mock.calls).toEqual([[true]]);
    expect(isSaved()).toBe(true);
  });

  it("follows an owner who holds the value, also one who refuses", async () => {
    const { rerender } = render(<Owner guest />);
    fireEvent.click(heart());
    await waitFor(() => expect(isSaved()).toBe(false));
    rerender(<Owner guest={false} />);
    fireEvent.click(heart());
    await act(() => new Promise((resolve) => setTimeout(resolve, 5)));
    expect(isSaved()).toBe(true);
  });

  it("says nothing of a failure once it is as it was wanted", async () => {
    const save = () => Promise.reject(new Error("offline"));
    const { rerender } = render(
      <WishlistButton itemName="Linen shirt" saved={false} onSavedChange={save} />,
    );
    fireEvent.click(heart());
    expect(await screen.findByText("Not saved. Try again.", { selector: "p *" })).toBeVisible();
    // Another heart on the page has saved it.
    rerender(<WishlistButton itemName="Linen shirt" saved onSavedChange={save} />);
    expect(screen.queryByText(/Try again/, { selector: "p *" })).toBeNull();
  });

  it("stays as it is while it is disabled", () => {
    const onSavedChange = vi.fn();
    render(<WishlistButton itemName="Linen shirt" disabled onSavedChange={onSavedChange} />);
    fireEvent.click(heart());
    expect(onSavedChange).not.toHaveBeenCalled();
    expect(isSaved()).toBe(false);
  });

  it("takes a ref, classes, attributes and a count", () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <WishlistButton
        ref={ref}
        itemName="Linen shirt"
        variant="overlay"
        size="sm"
        className="absolute"
        data-testid="x"
        defaultCount={12}
        locale="en-US"
      />,
    );
    expect(ref.current).toBe(screen.getByTestId("x"));
    expect(ref.current).toHaveClass("absolute", "bg-card");
    expect(ref.current).toHaveAttribute("data-variant", "overlay");
    expect(ref.current).toHaveAccessibleName("Save Linen shirt 12");
  });

  it("renders on a server", () => {
    const html = renderToString(<WishlistButton itemName="Linen shirt" defaultSaved />);
    expect(html).toContain('aria-pressed="true"');
  });
});

const two = [
  { id: "kitchen", name: "Kitchen", has: false, count: 4 },
  { id: "living", name: "Living room", has: false, count: 1 },
];

type Change = (id: string, has: boolean) => unknown;

/** Holds the lists as an app does. */
const Shop = forwardRef<
  HTMLDivElement,
  { start?: WishlistMenuProps["lists"]; onChange?: Change } & Partial<
    ComponentPropsWithoutRef<typeof WishlistMenu>
  >
>(function Shop({ start = two, onChange, ...props }, ref) {
  const [lists, setLists] = useState(start);
  return (
    <WishlistMenu
      ref={ref}
      itemName="Linen shirt"
      lists={lists}
      onListChange={(id, has) => {
        const answer = onChange?.(id, has);
        const follow = () =>
          setLists((now) =>
            now.map((list) =>
              list.id === id
                ? {
                    ...list,
                    has,
                    count: (list.count ?? 0) + Number(has) - Number(list.has),
                  }
                : list,
            ),
          );
        if (answer instanceof Promise) return answer.then(follow);
        follow();
      }}
      onCreate={(name) => {
        const list = { id: name.toLowerCase(), name, has: false, count: 0 };
        setLists((now) => [...now, list]);
        return Promise.resolve(list);
      }}
      {...props}
    />
  );
});

const chooser = () => screen.getByRole("button", { name: "Choose lists for Linen shirt" });
const box = (name: RegExp) => screen.getByRole("checkbox", { name });
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 5)));

describe("WishlistMenu", () => {
  it("saves to the default list with one press and then offers the others", async () => {
    const onChange = vi.fn();
    const { baseElement } = render(<Shop defaultList="living" onChange={onChange} />);
    fireEvent.click(heart());
    await settle();
    expect(onChange.mock.calls).toEqual([["living", true]]);
    expect(isSaved()).toBe(true);
    const note = screen.getByRole("dialog", { name: "Saved to Living room" });
    // Nobody asked for the note, so it doesn't take the focus.
    expect(note).not.toContainElement(document.activeElement as HTMLElement);
    fireEvent.click(within(note).getByRole("button", { name: "Change" }));
    expect(screen.getByRole("dialog", { name: "Save Linen shirt to" })).toHaveFocus();
    expect(box(/Living room/)).toBeChecked();
    expect(box(/Kitchen/)).not.toBeChecked();
    await expectNoA11yViolations(baseElement);
  });

  it("can hold it in two lists, and leaving the last means not saved", async () => {
    render(<Shop />);
    await userEvent.click(chooser());
    fireEvent.click(box(/Kitchen/));
    await settle();
    fireEvent.click(box(/Living room/));
    await settle();
    expect(box(/Kitchen/)).toBeChecked();
    expect(box(/Living room 2 items/)).toBeChecked();
    expect(isSaved()).toBe(true);
    fireEvent.click(box(/Kitchen/));
    await settle();
    expect(isSaved()).toBe(true);
    fireEvent.click(box(/Living room/));
    await settle();
    expect(isSaved()).toBe(false);
  });

  it("takes it off every list with a press, and puts it back in all of them", async () => {
    const onChange = vi.fn();
    render(<Shop start={two.map((list) => ({ ...list, has: true }))} onChange={onChange} />);
    fireEvent.click(heart());
    await settle();
    expect(isSaved()).toBe(false);
    const note = screen.getByRole("dialog", { name: "Taken off Kitchen and Living room" });
    fireEvent.click(within(note).getByRole("button", { name: "Undo" }));
    await settle();
    expect(isSaved()).toBe(true);
    expect(onChange.mock.calls.slice(2)).toEqual([
      ["kitchen", true],
      ["living", true],
    ]);
  });

  it("counts at once, and goes back with a message when a change fails", async () => {
    let refuse = () => {};
    const onChange = () => new Promise<void>((_, no) => (refuse = () => no(new Error("offline"))));
    render(<Shop onChange={onChange} />);
    await userEvent.click(chooser());
    fireEvent.click(box(/Kitchen/));
    expect(box(/Kitchen 5 items/)).toBeChecked();
    await act(async () => refuse());
    expect(box(/Kitchen 4 items/)).not.toBeChecked();
    expect(screen.getByText("Not changed. Try again.")).toBeVisible();
  });

  it("closes the note by itself, but not while somebody is in it", () => {
    vi.useFakeTimers();
    render(<Shop />);
    fireEvent.click(heart());
    act(() => vi.advanceTimersByTime(100));
    fireEvent.pointerEnter(screen.getByRole("dialog"));
    act(() => vi.advanceTimersByTime(20_000));
    expect(screen.getByRole("dialog")).toHaveAttribute("data-open");
    fireEvent.pointerLeave(screen.getByRole("dialog"));
    act(() => vi.advanceTimersByTime(6100));
    expect(document.querySelector("[data-slot=popover-content][data-open]")).toBeNull();
  });

  const openPopup = () => document.querySelector("[data-slot=popover-content][data-open]");

  it("closes the next note by itself, too, when Undo went from under the pointer", () => {
    vi.useFakeTimers();
    render(<Shop start={two.map((list) => ({ ...list, has: true }))} />);
    fireEvent.click(heart());
    act(() => vi.advanceTimersByTime(100));
    fireEvent.pointerEnter(screen.getByRole("dialog"));
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    act(() => vi.advanceTimersByTime(1000));
    expect(openPopup()).toBeNull();
    fireEvent.click(heart());
    act(() => vi.advanceTimersByTime(100));
    expect(openPopup()).not.toBeNull();
    act(() => vi.advanceTimersByTime(6100));
    expect(openPopup()).toBeNull();
  });

  it("keeps the note while the focus is in it, though the pointer leaves", () => {
    vi.useFakeTimers();
    render(<Shop />);
    fireEvent.click(heart());
    act(() => vi.advanceTimersByTime(100));
    act(() => screen.getByRole("button", { name: "Change" }).focus());
    fireEvent.pointerEnter(screen.getByRole("dialog"));
    fireEvent.pointerLeave(screen.getByRole("dialog"));
    act(() => vi.advanceTimersByTime(20_000));
    expect(openPopup()).not.toBeNull();
  });

  it("takes the note back when the owner refuses", async () => {
    render(<WishlistMenu itemName="Linen shirt" lists={two} onListChange={() => {}} />);
    fireEvent.click(heart());
    await waitFor(() => expect(isSaved()).toBe(false));
    await waitFor(() => expect(openPopup()).toBeNull());
  });

  it("tells of a late failure in a note, not by opening the lists again", async () => {
    let refuse = () => {};
    const onChange = () => new Promise<void>((_, no) => (refuse = () => no(new Error("offline"))));
    render(<Shop onChange={onChange} />);
    await userEvent.click(chooser());
    fireEvent.click(box(/Kitchen/));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(openPopup()).toBeNull());
    await act(async () => refuse());
    expect(screen.getByRole("dialog", { name: "Not changed. Try again." })).toBeVisible();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("takes it off again before the lists have followed", async () => {
    const onListChange = vi.fn(() => Promise.resolve());
    render(<WishlistMenu itemName="Linen shirt" lists={two} onListChange={onListChange} />);
    fireEvent.click(heart());
    await settle();
    fireEvent.click(heart());
    await settle();
    expect(onListChange.mock.calls).toEqual([
      ["kitchen", true],
      ["kitchen", false],
    ]);
    expect(isSaved()).toBe(false);
  });

  it("goes from the note to the lists by the other button, too, with the focus", async () => {
    render(<Shop />);
    fireEvent.click(heart());
    await settle();
    await userEvent.click(chooser());
    expect(screen.getByRole("dialog", { name: "Save Linen shirt to" })).toHaveFocus();
  });

  it("makes a list in place and puts the thing in it", async () => {
    const onChange = vi.fn();
    render(<Shop onChange={onChange} />);
    await userEvent.click(chooser());
    await userEvent.click(screen.getByRole("button", { name: "New list" }));
    expect(screen.getByRole("textbox", { name: "Name of the list" })).toHaveFocus();
    await userEvent.keyboard("Garden{Enter}");
    await settle();
    expect(box(/Garden 1 item$/)).toBeChecked();
    expect(onChange.mock.calls).toEqual([["garden", true]]);
    expect(screen.getByRole("button", { name: "New list" })).toHaveFocus();
  });

  it("refuses a name that is taken, in words", async () => {
    const onCreate = vi.fn();
    render(<Shop onCreate={onCreate} />);
    await userEvent.click(chooser());
    await userEvent.click(screen.getByRole("button", { name: "New list" }));
    await userEvent.keyboard(" kitchen {Enter}");
    const field = screen.getByRole("textbox", { name: "Name of the list" });
    expect(field).toHaveAccessibleDescription("You already have a list called Kitchen.");
    expect(field).toBeInvalid();
    expect(onCreate).not.toHaveBeenCalled();
    await userEvent.keyboard("s");
    expect(field).toBeValid();
  });

  it("doesn't send the form that it stands in", async () => {
    const onSubmit = vi.fn((event) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Shop />
      </form>,
    );
    fireEvent.click(heart());
    await settle();
    await userEvent.click(chooser());
    await userEvent.click(screen.getByRole("button", { name: "New list" }));
    await userEvent.keyboard("Garden{Enter}");
    await settle();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("asks for a first list when there is none", async () => {
    render(<Shop start={[]} />);
    fireEvent.click(heart());
    await settle();
    expect(isSaved()).toBe(false);
    await userEvent.type(screen.getByRole("textbox", { name: "Name of the list" }), "Home{Enter}");
    await settle();
    expect(isSaved()).toBe(true);
  });

  it("gets a search once there are many lists", async () => {
    const many = Array.from({ length: 30 }, (_, i) => ({
      id: `${i}`,
      name: `Room ${i + 1}`,
      has: false,
    }));
    render(<Shop start={many} />);
    await userEvent.click(chooser());
    const search = screen.getByRole("searchbox", { name: "Find a list" });
    await userEvent.type(search, "room 30");
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
    await userEvent.type(search, "x");
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByText("No list with that name")).toBeVisible();
  });

  it("gives the focus back on Escape", async () => {
    render(<Shop />);
    await userEvent.click(chooser());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(chooser()).toHaveFocus());
  });

  it("works in StrictMode, takes a ref and attributes", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <StrictMode>
        <Shop ref={ref} data-testid="x" className="absolute" disabled />
      </StrictMode>,
    );
    expect(ref.current).toBe(screen.getByTestId("x"));
    expect(ref.current).toHaveClass("absolute");
    expect(heart()).toBeDisabled();
    expect(chooser()).toBeDisabled();
  });
});
