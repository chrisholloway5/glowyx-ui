import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Field, FieldLabel } from "./field.js";
import {
  SortableGroup,
  type SortableGroupProps,
  SortableHandle,
  SortableItem,
  SortableList,
  type SortableListProps,
} from "./sortable-list.js";

// Every item is 40px high and stands where its place in the list says. Real layouts, scrolling, touch
// and the look are in e2e/items/sortable-list.spec.ts.
beforeEach(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const list = this.closest("[data-slot=sortable-list-items]");
    if (!list) return new DOMRect(0, 0, 0, 0);
    const left = [...document.querySelectorAll("[data-slot=sortable-list-items]")].indexOf(list);
    if (this === list)
      return new DOMRect(left * 200, 0, 180, Math.max(list.children.length, 1) * 40);
    const item = this.closest("li");
    const index = item ? [...list.children].indexOf(item) : 0;
    return new DOMRect(left * 200, index * 40, 180, 40);
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const upper = (id: string) => id.toUpperCase();

function List(props: Partial<SortableListProps>) {
  return (
    <SortableList
      label="Letters"
      defaultValue={["a", "b", "c", "d"]}
      getItemLabel={upper}
      {...props}
    >
      {(id, index) => (
        <SortableItem value={id} data-index={index}>
          <SortableHandle />
          <span data-testid="name">{id}</span>
          <input aria-label={`Note on ${id}`} />
        </SortableItem>
      )}
    </SortableList>
  );
}

const orderOf = (list = "Letters") =>
  within(screen.getByRole("list", { name: list }))
    .queryAllByTestId("name")
    .map((name) => name.textContent)
    .join("");
const handle = (id: string) => screen.getByRole("button", { name: `Reorder ${upper(id)}` });

function pointer(type: string, target: Element | Window, x: number, y: number) {
  const event = new MouseEvent(type, {
    ...{ bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 1, button: 0 },
  });
  Object.defineProperties(event, {
    pointerId: { value: 1 },
    isPrimary: { value: true },
    pointerType: { value: "mouse" },
  });
  act(() => void target.dispatchEvent(event));
}
/** Takes hold of an item in its middle. */
const grab = (id: string) => {
  const { left, top } = handle(id).getBoundingClientRect();
  pointer("pointerdown", handle(id), left + 10, top + 20);
};
const drag = (id: string, ...ways: [x: number, y: number][]) => {
  grab(id);
  for (const [x, y] of ways) pointer("pointermove", window, x, y);
};
const drop = () => pointer("pointerup", window, 0, 0);

async function choose(id: string, entry: string) {
  const user = userEvent.setup();
  await user.click(handle(id));
  await user.click(await screen.findByRole("menuitem", { name: entry }));
}

describe("SortableList", () => {
  it("is a named list with a handle for each item", () => {
    render(<List className="mine" id="letters" data-extra="" />);
    const list = screen.getByRole("list", { name: "Letters" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
    expect(handle("a")).toHaveAttribute("aria-haspopup", "menu");
    const root = list.closest("[data-slot=sortable-list]");
    expect(root).toHaveClass("mine");
    expect(root).toHaveAttribute("id", "letters");
    expect(root).toHaveAttribute("data-extra");
  });

  it("calls onValueChange once for each drop, not on every step", () => {
    const onValueChange = vi.fn();
    const onReorder = vi.fn();
    render(<List onValueChange={onValueChange} onReorder={onReorder} id="letters" />);
    drag("a", [10, 60], [10, 100], [10, 105]);
    expect(onValueChange).not.toHaveBeenCalled();
    drop();
    expect(onValueChange.mock.calls).toEqual([[["b", "c", "a", "d"]]]);
    expect(onReorder.mock.calls).toEqual([
      [
        {
          item: "a",
          from: { group: "letters", index: 0 },
          to: { group: "letters", index: 2 },
        },
      ],
    ]);
    expect(orderOf()).toBe("bcad");
  });

  it("does the same from the menu", async () => {
    const onValueChange = vi.fn();
    render(<List onValueChange={onValueChange} />);
    await choose("a", "Move to the end");
    expect(onValueChange.mock.calls).toEqual([[["b", "c", "d", "a"]]]);
    await choose("c", "Move up");
    expect(orderOf()).toBe("cbda");
  });

  it("moves with Alt and an arrow key, and says where the item is now", () => {
    vi.useFakeTimers();
    render(<List />);
    fireEvent.keyDown(handle("a"), { key: "ArrowDown", altKey: true });
    expect(orderOf()).toBe("bacd");
    act(() => void vi.advanceTimersByTime(600));
    expect(screen.getByText("A, moved to position 2 of 4")).toBeInTheDocument();
  });

  it("leaves the order to its owner", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<List value={["a", "b", "c"]} onValueChange={onValueChange} />);
    fireEvent.keyDown(handle("a"), { key: "ArrowDown", altKey: true });
    expect(onValueChange).toHaveBeenCalledWith(["b", "a", "c"]);
    expect(orderOf()).toBe("abc");
    rerender(<List value={["c", "a"]} onValueChange={onValueChange} />);
    expect(orderOf()).toBe("ca");
  });

  it("keeps what is typed in an item, since the element itself moves", async () => {
    render(<List />);
    const note = screen.getByRole("textbox", { name: "Note on a" });
    await userEvent.type(note, "kept");
    drag("a", [10, 100]);
    drop();
    expect(orderOf()).toBe("bcad");
    expect(screen.getByRole("textbox", { name: "Note on a" })).toBe(note);
    expect(note).toHaveValue("kept");
  });

  it("shows the gap where the item would land", () => {
    render(<List />);
    const list = screen.getByRole("list", { name: "Letters" });
    drag("a", [10, 100]);
    expect(list).toHaveAttribute("data-gap");
    // Two rows, whose lines lie on each other.
    expect(list.style.getPropertyValue("--glowyx-sortable-list-top")).toBe("78px");
    expect(list.style.getPropertyValue("--glowyx-sortable-list-height")).toBe("40px");
    drop();
    expect(list).not.toHaveAttribute("data-gap");
  });

  it("puts an only item's handle out of use, but not out of the focus", async () => {
    const onValueChange = vi.fn();
    render(<List defaultValue={["a"]} onValueChange={onValueChange} />);
    expect(handle("a")).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(handle("a"));
    expect(handle("a")).toHaveFocus();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    drag("a", [10, 100]);
    expect(screen.getByRole("listitem")).not.toHaveAttribute("data-dragging");
  });

  it("moves nothing while it is disabled", () => {
    render(<List disabled handle="item" />);
    expect(handle("a")).toBeDisabled();
    pointer("pointerdown", screen.getAllByRole("listitem")[0] as Element, 10, 20);
    pointer("pointermove", window, 10, 100);
    drop();
    expect(orderOf()).toBe("abcd");
  });

  it("drags by the whole item, but not by a field in it", () => {
    render(<List handle="item" />);
    pointer("pointerdown", screen.getByRole("textbox", { name: "Note on a" }), 10, 20);
    pointer("pointermove", window, 10, 100);
    drop();
    expect(orderOf()).toBe("abcd");
    pointer("pointerdown", screen.getAllByRole("listitem")[0] as Element, 10, 20);
    pointer("pointermove", window, 10, 100);
    drop();
    expect(orderOf()).toBe("bcad");
  });

  it("ends a drag when the list changes meanwhile, and says so", () => {
    vi.useFakeTimers();
    const onValueChange = vi.fn();
    const { rerender } = render(<List value={["a", "b", "c"]} onValueChange={onValueChange} />);
    drag("a", [10, 100]);
    rerender(<List value={["a", "c"]} onValueChange={onValueChange} />);
    expect(document.querySelector("[data-dragging]")).toBeNull();
    drop();
    expect(onValueChange).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(600));
    expect(screen.getByText("The list has changed, so A was not moved")).toBeInTheDocument();
  });

  it("numbers the items by their place", () => {
    render(<List numbered />);
    const numbers = () =>
      [...document.querySelectorAll("[data-slot=sortable-item-number]")].map(
        (number) =>
          `${number.textContent}${number.parentElement?.querySelector("input")?.ariaLabel?.at(-1)}`,
      );
    expect(numbers()).toEqual(["1a", "2b", "3c", "4d"]);
    fireEvent.keyDown(handle("d"), { key: "ArrowUp", altKey: true });
    expect(numbers()).toEqual(["1a", "2b", "3d", "4c"]);
    expect(screen.getByRole("list").localName).toBe("ol");
  });

  it("shows words in an empty list, and none in a full one", () => {
    const { rerender } = render(<List value={[]} empty="No letters yet" />);
    expect(screen.getByText("No letters yet")).toBeInTheDocument();
    rerender(<List value={["a"]} empty="No letters yet" />);
    expect(screen.queryByText("No letters yet")).not.toBeInTheDocument();
  });

  it("takes words for another language", async () => {
    render(<List labels={{ handle: (item) => `${item} verschieben`, down: "Nach unten" }} />);
    await userEvent.click(screen.getByRole("button", { name: "A verschieben" }));
    expect(await screen.findByRole("menuitem", { name: "Nach unten" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Move to the end" })).toBeInTheDocument();
  });
});

describe("a fixed item", () => {
  const first = (id: string) => id === "a";

  it("has a lock in place of its handle", () => {
    render(<List isItemDisabled={first} />);
    expect(screen.queryByRole("button", { name: "Reorder A" })).not.toBeInTheDocument();
    expect(screen.getByText("Stays in place")).toBeInTheDocument();
  });

  it("has the handle's className on its lock, so that both stand in the same place", () => {
    render(
      <SortableList label="Letters" defaultValue={["a", "b"]} isItemDisabled={first}>
        {(id) => (
          <SortableItem value={id}>
            {id}
            <SortableHandle className="ms-auto" />
          </SortableItem>
        )}
      </SortableList>,
    );
    for (const handle of document.querySelectorAll("[data-slot=sortable-handle]")) {
      expect(handle).toHaveClass("ms-auto");
    }
  });

  it("keeps the first place, and the others count with it", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onReorder = vi.fn();
    render(<List isItemDisabled={first} onReorder={onReorder} />);
    drag("d", [10, 10], [10, 0]);
    drop();
    expect(orderOf()).toBe("adbc");
    expect(onReorder).toHaveBeenCalledWith(
      expect.objectContaining({
        from: expect.objectContaining({ index: 3 }),
        to: expect.objectContaining({ index: 1 }),
      }),
    );
    expect(await screen.findByText("D, moved to position 2 of 4")).toBeInTheDocument();
  });

  it("keeps its index when the others go round it", async () => {
    render(<List isItemDisabled={(id) => id === "b"} />);
    await choose("a", "Move down");
    expect(orderOf()).toBe("cbad");
    await choose("d", "Move to the start");
    expect(orderOf()).toBe("dbca");
  });
});

describe("in a form", () => {
  it("sends the ids in order, and goes back to the default on a reset", async () => {
    const { container } = render(
      <form>
        <List name="letters" />
        <button type="reset">Reset</button>
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    fireEvent.keyDown(handle("a"), { key: "ArrowDown", altKey: true });
    expect(new FormData(form).getAll("letters")).toEqual(["b", "a", "c", "d"]);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await vi.waitFor(() => expect(orderOf()).toBe("abcd"));
    expect(new FormData(form).getAll("letters")).toEqual(["a", "b", "c", "d"]);
  });

  it("sends nothing while it is disabled", () => {
    const { container } = render(
      <form>
        <List name="letters" disabled />
      </form>,
    );
    expect([...new FormData(container.querySelector("form") as HTMLFormElement)]).toEqual([]);
  });
});

describe("in a Field", () => {
  it("takes its name from the label", () => {
    render(
      <Field>
        <FieldLabel>Your letters</FieldLabel>
        <List name="letters" />
      </Field>,
    );
    expect(screen.getByRole("list", { name: "Your letters" })).toBeInTheDocument();
  });

  it("can't be moved while the Field is disabled", () => {
    render(
      <Field disabled>
        <FieldLabel>Your letters</FieldLabel>
        <List name="letters" handle="item" />
      </Field>,
    );
    expect(handle("a")).toBeDisabled();
    pointer("pointerdown", screen.getAllByRole("listitem")[0] as Element, 10, 20);
    pointer("pointermove", window, 10, 100);
    drop();
    expect(orderOf("Your letters")).toBe("abcd");
  });

  it("tells the Field that somebody was in it", () => {
    render(
      <Field data-testid="field">
        <List name="letters" />
      </Field>,
    );
    act(() => handle("a").focus());
    act(() => handle("a").blur());
    expect(screen.getByTestId("field")).toHaveAttribute("data-touched");
  });
});

type Lists = { today: string[]; later: string[]; done: string[] };
const start: Lists = { today: ["a", "b"], later: ["c"], done: [] };

function Tasks(props: Partial<SortableGroupProps<keyof Lists>>) {
  return (
    <SortableGroup<keyof Lists> defaultValue={start} getItemLabel={upper} {...props}>
      {(["today", "later", "done"] as const).map((id) => (
        <SortableList key={id} id={id} label={id} empty={`Nothing ${id}`}>
          {(item) => (
            <SortableItem value={item}>
              <SortableHandle />
              <span data-testid="name">{item}</span>
            </SortableItem>
          )}
        </SortableList>
      ))}
    </SortableGroup>
  );
}

function Owner() {
  const [lists, setLists] = useState(start);
  return (
    <>
      <Tasks value={lists} onValueChange={setLists} />
      <output>{JSON.stringify(lists)}</output>
    </>
  );
}

describe("SortableGroup", () => {
  it("moves an item to another list, by drag and from the menu", async () => {
    const onValueChange = vi.fn();
    render(<Tasks onValueChange={onValueChange} />);
    drag("a", [210, 10], [210, 0]);
    drop();
    expect(onValueChange.mock.calls).toEqual([[{ today: ["b"], later: ["a", "c"], done: [] }]]);
    await choose("c", "Move to today");
    expect(orderOf("today")).toBe("bc");
    expect(orderOf("later")).toBe("a");
  });

  it("puts an item in an empty list, with the focus on it and its place said", async () => {
    render(<Tasks />);
    expect(screen.getByText("Nothing done")).toBeInTheDocument();
    drag("a", [410, 20], [410, 22]);
    drop();
    expect(orderOf("done")).toBe("a");
    expect(screen.queryByText("Nothing done")).not.toBeInTheDocument();
    expect(await screen.findByText("A, moved to position 1 of 1 in done")).toBeInTheDocument();
  });

  it("offers only the lists that canMove allows", async () => {
    render(<Tasks canMove={(_, from, to) => from === "today" && to === "done"} />);
    await userEvent.click(handle("a"));
    expect((await screen.findAllByRole("menuitem")).map((entry) => entry.textContent)).toEqual([
      "Move down",
      "Move to done",
    ]);
  });

  it("offers no list that isn't in the page, and keeps what is in it", async () => {
    const onValueChange = vi.fn();
    render(
      <SortableGroup
        defaultValue={{ ...start, archive: ["z"] }}
        getItemLabel={upper}
        onValueChange={onValueChange}
      >
        <SortableList id="today" label="Today">
          {(id) => (
            <SortableItem value={id}>
              <SortableHandle />
            </SortableItem>
          )}
        </SortableList>
      </SortableGroup>,
    );
    await userEvent.click(handle("a"));
    expect((await screen.findAllByRole("menuitem")).map((entry) => entry.textContent)).toEqual([
      "Move down",
    ]);
    await userEvent.click(screen.getByRole("menuitem", { name: "Move down" }));
    expect(onValueChange).toHaveBeenCalledWith({
      ...{ today: ["b", "a"], later: ["c"], done: [], archive: ["z"] },
    });
  });

  it("is controlled by its owner, and hands back every list", () => {
    render(
      <StrictMode>
        <Owner />
      </StrictMode>,
    );
    fireEvent.keyDown(handle("b"), { key: "ArrowRight", altKey: true });
    expect(screen.getByText('{"today":["a"],"later":["c","b"],"done":[]}')).toBeInTheDocument();
  });

  it("leaves a list inside an item alone", () => {
    render(
      <SortableGroup defaultValue={{ outer: ["x"] }}>
        <SortableList id="outer" label="Outer">
          {(id) => (
            <SortableItem value={id}>
              <List />
            </SortableItem>
          )}
        </SortableList>
      </SortableGroup>,
    );
    fireEvent.keyDown(handle("a"), { key: "ArrowDown", altKey: true });
    expect(orderOf()).toBe("bacd");
  });
});
