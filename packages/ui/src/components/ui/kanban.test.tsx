import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type KanbanCardData, type KanbanMove, moveCard } from "../../lib/kanban-moves.js";
import {
  Kanban,
  KanbanAdd,
  KanbanCard,
  KanbanCards,
  KanbanColumn,
  KanbanColumnHeader,
  type KanbanProps,
} from "./kanban.js";

interface Task extends KanbanCardData {
  title: string;
}

const columns = [
  { id: "todo", label: "To do" },
  { id: "doing", label: "In progress", limit: 2 },
  { id: "review", label: "Review" },
];
const tasks: Task[] = [
  { id: "plaster", column: "todo", title: "Plaster the walls" },
  { id: "paint", column: "todo", title: "Buy the paint" },
  { id: "cables", column: "doing", title: "Pull the cables" },
];

type BoardProps = Partial<KanbanProps<Task>> & {
  start?: Task[];
  /** An owner who refuses every move. */
  stubborn?: boolean;
  onAdd?: (column: string, text: string, lane: string | undefined) => unknown;
  href?: (card: Task) => string;
  count?: number | null;
};
let setCards: (next: Task[] | ((now: Task[]) => Task[])) => void;
let draws = 0;

function Words({ children }: { children: string }) {
  draws += 1;
  return <p>{children}</p>;
}

function Board({
  start = tasks,
  stubborn = false,
  onMove,
  onAdd,
  href,
  count,
  ...props
}: BoardProps) {
  const [cards, set] = useState(start);
  setCards = set;
  return (
    <Kanban<Task>
      label="Kitchen"
      columns={columns}
      cards={cards}
      getCardLabel={(card) => card.title}
      onMove={(move) => {
        onMove?.(move);
        if (!stubborn) set((now) => moveCard(now, move));
      }}
      {...props}
    >
      {(column, cards) => (
        <KanbanColumn value={column.id}>
          <KanbanColumnHeader count={count} />
          <KanbanCards>
            {cards.map((card) => (
              <KanbanCard key={card.id} value={card.id} title={card.title} href={href?.(card)}>
                <Words>{`Notes on ${card.id}`}</Words>
              </KanbanCard>
            ))}
          </KanbanCards>
          {onAdd && <KanbanAdd onAdd={onAdd} />}
        </KanbanColumn>
      )}
    </Kanban>
  );
}

const column = (name: string) => screen.getByRole("group", { name });
const titles = (name: string) =>
  within(column(name))
    .queryAllByRole("listitem")
    .map(
      (item) =>
        item.querySelector("[data-slot=kanban-card-title],[data-slot=link-overlay]")?.textContent,
    );
const handle = (title: string) => screen.getByRole("button", { name: `Move ${title}` });
const said = () =>
  [...document.querySelectorAll("[data-slot=announcer]")].map((one) => one.textContent).join("");

/** What stands in the menu of a handle. */
const menuOf = async (user: ReturnType<typeof userEvent.setup>, title: string) => {
  await user.click(handle(title));
  return (await screen.findAllByRole("menuitem")).map((item) => item.textContent);
};
const itemOf = (id: string) =>
  document.querySelector<HTMLElement>(`[data-motion-key=${id}]`) as HTMLElement;
const many = (count: number, column = "todo"): Task[] =>
  Array.from({ length: count }, (_, at) => ({ id: `t${at}`, column, title: `Task ${at}` }));

// ---- A layout for drags: columns of 280 px every 300 px, and cards of 50 px below a header of 50. The real one, with
// scrolling, the top layer and touch, is in e2e/items/kanban.spec.ts.

const placeOf = (element: Element) =>
  Array.prototype.indexOf.call(element.parentElement?.children, element);
function layOut() {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const column = this.closest("[data-slot=kanban-column]");
    if (!column) return new DOMRect(0, 0, 900, 600);
    const at = placeOf(column);
    const { slot } = (this as HTMLElement).dataset;
    if (slot === "kanban-item") return new DOMRect(at * 300, 50 + placeOf(this) * 50, 280, 50);
    return slot === "kanban-cards"
      ? new DOMRect(at * 300, 50, 280, 550)
      : new DOMRect(at * 300, 0, 280, 600);
  });
}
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
/** Takes hold of a card in its middle. */
const grab = (id: string) => {
  const { left, top } = itemOf(id).getBoundingClientRect();
  pointer("pointerdown", itemOf(id), left + 140, top + 25);
};
/** The middle of a column, at a height. */
const over = (column: number, y: number) => pointer("pointermove", window, column * 300 + 140, y);
const letGo = () => pointer("pointerup", window, 0, 0);

beforeEach(() => {
  draws = 0;
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("Kanban", () => {
  it("is a group with a group for each column, which has a heading, a number and a list", () => {
    render(<Board />);
    expect(screen.getByRole("group", { name: "Kitchen" })).toBeInTheDocument();
    expect(titles("To do")).toEqual(["Plaster the walls", "Buy the paint"]);
    expect(titles("In progress")).toEqual(["Pull the cables"]);
    expect(
      within(column("To do")).getByRole("heading", { level: 3, name: "To do" }),
    ).toBeInTheDocument();
    expect(within(column("To do")).getByText("2 cards")).toBeInTheDocument();
    expect(within(column("In progress")).getByText("1 card, at most 2")).toBeInTheDocument();
    expect(within(column("Review")).queryByRole("list")).toBeNull();
    expect(within(column("Review")).getByText("No cards")).toBeInTheDocument();
  });

  it("moves a card to another column from its menu, tells it, and the focus goes along", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn<(move: KanbanMove<Task>) => void>();
    render(<Board onMove={onMove} />);
    await user.click(handle("Buy the paint"));
    const names = (await screen.findAllByRole("menuitem")).map((item) => item.textContent);
    expect(names).toEqual(["Move to In progress", "Move to Review", "Move up"]);
    await user.click(screen.getByRole("menuitem", { name: "Move to In progress" }));
    expect(onMove).toHaveBeenCalledExactlyOnceWith({
      card: tasks[1],
      from: { column: "todo", index: 1, after: "plaster" },
      to: { column: "doing", index: 1, after: "cables" },
    });
    expect(titles("In progress")).toEqual(["Pull the cables", "Buy the paint"]);
    await waitFor(() => expect(handle("Buy the paint")).toHaveFocus());
    await waitFor(() =>
      expect(said()).toBe("Buy the paint, moved to In progress, position 2 of 2"),
    );
  });

  it("takes a ref, a class and other props, and gives each part its own", () => {
    const ref = createRef<HTMLElement>();
    const card = createRef<HTMLElement>();
    render(
      <Kanban
        ref={ref}
        label="Kitchen"
        columns={[{ id: "todo", label: "To do" }]}
        cards={[{ id: "1", column: "todo" }]}
        getCardLabel={() => "One"}
        className="my-board"
        data-testid="board"
        headingLevel={2}
      >
        {(column) => (
          <KanbanColumn value={column.id} className="my-column">
            <KanbanColumnHeader tone="info" className="my-header">
              <button type="button">More</button>
            </KanbanColumnHeader>
            <KanbanCards className="my-cards">
              <KanbanCard ref={card} value="1" title="One" className="my-card" id="one" />
            </KanbanCards>
          </KanbanColumn>
        )}
      </Kanban>,
    );
    expect(ref.current).toBe(screen.getByTestId("board"));
    expect(ref.current).toHaveClass("my-board");
    expect(screen.getByRole("heading", { level: 2, name: "To do" })).toBeInTheDocument();
    expect(card.current).toHaveAttribute("id", "one");
    for (const part of ["column", "header", "cards", "card"]) {
      expect(document.querySelector(`.my-${part}`)).toHaveAttribute("data-slot");
    }
    expect(screen.getByRole("button", { name: "More" })).toBeInTheDocument();
  });

  it("says what is wrong when a part has no board, or a column isn't one of its own", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<KanbanCard value="1" title="One" />)).toThrow(/Kanban/);
    expect(() =>
      render(
        <Kanban label="A" columns={columns} cards={[]} getCardLabel={() => ""}>
          {() => <KanbanColumn value="nowhere" />}
        </Kanban>,
      ),
    ).toThrow('KanbanColumn: "nowhere" isn\'t the id of a column of this Kanban.');
  });

  it("doesn't draw a card whose column isn't there, and moves the others", async () => {
    const user = userEvent.setup();
    render(<Board start={[{ id: "lost", column: "gone", title: "Lost" }, ...tasks]} />);
    expect(screen.queryByText("Lost")).toBeNull();
    expect(await menuOf(user, "Pull the cables")).toEqual(["Move to To do", "Move to Review"]);
  });

  it("warns by words and by a sign when a column has more than its limit", () => {
    render(<Board start={many(3, "doing")} />);
    const count = column("In progress").querySelector("[data-slot=kanban-count]");
    expect(count).toHaveAttribute("data-over-limit");
    expect(count?.querySelector("svg")).not.toBeNull();
    expect(count).toHaveTextContent("3/23 cards, at most 2");
  });

  it("shows a number of your own, or none", () => {
    const { rerender } = render(<Board count={120} />);
    expect(within(column("To do")).getByText("120 cards")).toBeInTheDocument();
    rerender(<Board count={null} />);
    expect(document.querySelector("[data-slot=kanban-count]")).toBeNull();
  });

  it("opens a card by its title, or follows its link", async () => {
    const user = userEvent.setup();
    const onCardOpen = vi.fn();
    const { rerender } = render(<Board onCardOpen={onCardOpen} />);
    await user.click(screen.getByRole("button", { name: "Buy the paint" }));
    expect(onCardOpen).toHaveBeenCalledExactlyOnceWith(tasks[1]);
    rerender(<Board onCardOpen={onCardOpen} href={({ id }) => `/tasks/${id}`} />);
    expect(screen.getByRole("link", { name: "Buy the paint" })).toHaveAttribute(
      "href",
      "/tasks/paint",
    );
  });

  it("has nothing to move without onMove, when disabled and while it loads", () => {
    const { rerender } = render(<Board disabled onAdd={vi.fn()} onColumnMove={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /^Move/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Add a card to To do" })).toBeDisabled();

    rerender(<Board loading onAdd={vi.fn()} onColumnMove={vi.fn()} />);
    expect(screen.getByRole("group", { name: "Kitchen" })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Loading cards")).toBeInTheDocument();
    expect(screen.queryByRole("listitem")).toBeNull();
    expect(screen.queryByText("No cards")).toBeNull();
    expect(document.querySelector("[data-slot=kanban-count],[data-slot=kanban-tabs-count]")).toBe(
      null,
    );

    rerender(
      <Kanban label="Kitchen" columns={columns} cards={tasks} getCardLabel={() => "One"}>
        {({ id }, cards) => (
          <KanbanColumn value={id}>
            <KanbanCards>
              {cards.map((card) => (
                <KanbanCard key={card.id} value={card.id} title={card.title} />
              ))}
            </KanbanCards>
          </KanbanColumn>
        )}
      </Kanban>,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.queryByRole("button", { name: /^Move/ })).toBeNull();
  });

  it("speaks another language, and keeps the words that aren't given", async () => {
    const user = userEvent.setup();
    render(
      <Board
        labels={{
          handle: (name) => `${name} verschieben`,
          toGroup: (name) => `Nach ${name}`,
          empty: "Keine Karten",
        }}
      />,
    );
    expect(screen.getByText("Keine Karten")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Buy the paint verschieben" }));
    const names = (await screen.findAllByRole("menuitem")).map((item) => item.textContent);
    expect(names).toEqual(["Nach In progress", "Nach Review", "Move up"]);
  });

  it("draws on a server what the browser takes over", async () => {
    const element = <Board onAdd={vi.fn()} collapsible defaultCollapsed={["review"]} />;
    const host = document.createElement("div");
    document.body.append(host);
    host.innerHTML = renderToString(element);
    expect(host.querySelectorAll("li")).toHaveLength(3);
    const onRecoverableError = vi.fn();
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(host, element, { onRecoverableError });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    act(() => root?.unmount());
    host.remove();
  });
});

describe("Kanban by keys and menus", () => {
  it("moves a card with Alt and an arrow key, and the focus stays on its handle", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(<Board onMove={onMove} />);
    act(() => handle("Buy the paint").focus());
    await user.keyboard("{Alt>}{ArrowUp}{/Alt}");
    expect(titles("To do")).toEqual(["Buy the paint", "Plaster the walls"]);
    expect(handle("Buy the paint")).toHaveFocus();
    await user.keyboard("{Alt>}{ArrowUp}{/Alt}");
    expect(onMove).toHaveBeenCalledTimes(1);
    await user.keyboard("{Alt>}{ArrowRight}{/Alt}");
    expect(titles("In progress")).toEqual(["Buy the paint", "Pull the cables"]);
    await waitFor(() => expect(handle("Buy the paint")).toHaveFocus());
    await user.keyboard("{Alt>}{ArrowRight}{/Alt}");
    expect(titles("Review")).toEqual(["Buy the paint"]);
    await waitFor(() => expect(handle("Buy the paint")).toHaveFocus());
  });

  it("offers only the columns that take a card, and says when there is none", async () => {
    const user = userEvent.setup();
    const canMove = vi.fn<NonNullable<BoardProps["canMove"]>>(
      ({ id }, { column }) => id === "paint" && column === "review",
    );
    render(<Board canMove={canMove} />);
    expect(await menuOf(user, "Buy the paint")).toEqual(["Move to Review", "Move up"]);
    expect(canMove).toHaveBeenCalledWith(tasks[1], { column: "review" });
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(await menuOf(user, "Pull the cables")).toEqual(["There is no other place for it"]);
    expect(screen.getByRole("menuitem")).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Escape}");
    act(() => handle("Buy the paint").focus());
    // Past the one that doesn't take it.
    await user.keyboard("{Alt>}{ArrowRight}{/Alt}");
    expect(titles("Review")).toEqual(["Buy the paint"]);
  });

  it("moves no card up or down in its column where that has an order of its own", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(<Board sorted onMove={onMove} />);
    expect(await menuOf(user, "Buy the paint")).toEqual(["Move to In progress", "Move to Review"]);
    await user.keyboard("{Escape}");
    act(() => handle("Buy the paint").focus());
    await user.keyboard("{Alt>}{ArrowUp}{/Alt}");
    expect(onMove).not.toHaveBeenCalled();
    await user.keyboard("{Alt>}{ArrowRight}{/Alt}");
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(titles("In progress")).toContain("Buy the paint");
  });

  it("leaves a card where an owner keeps it, and says nothing", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(<Board stubborn onMove={onMove} />);
    await user.click(handle("Buy the paint"));
    await user.click(await screen.findByRole("menuitem", { name: "Move to Review" }));
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(titles("To do")).toEqual(["Plaster the walls", "Buy the paint"]);
    await new Promise((done) => setTimeout(done, 250));
    expect(said()).toBe("");
  });

  it("tells the place in the whole list by the card above when it shows only some", async () => {
    const user = userEvent.setup();
    const all = [
      { id: "a", column: "todo", title: "Mine" },
      { id: "x", column: "doing", title: "Somebody else's" },
      { id: "b", column: "doing", title: "Mine, too" },
      { id: "y", column: "doing", title: "Somebody else's, too" },
    ];
    const onMove = vi.fn<(move: KanbanMove<Task>) => void>();
    render(<Board start={all.filter(({ title }) => title.startsWith("Mine"))} onMove={onMove} />);
    await user.click(handle("Mine"));
    await user.click(await screen.findByRole("menuitem", { name: "Move to In progress" }));
    const move = onMove.mock.calls[0]?.[0] as KanbanMove<Task>;
    expect(move.to).toEqual({ column: "doing", index: 1, after: "b" });
    expect(moveCard(all, move).map(({ id }) => id)).toEqual(["x", "b", "a", "y"]);
  });

  it("puts the columns in another order", async () => {
    const user = userEvent.setup();
    const onColumnMove = vi.fn();
    render(<Board onColumnMove={onColumnMove} />);
    expect(await menuOf(user, "To do")).toEqual(["Move later", "Move to the end"]);
    await user.click(screen.getByRole("menuitem", { name: "Move to the end" }));
    expect(onColumnMove).toHaveBeenCalledExactlyOnceWith({ column: "todo", from: 0, to: 2 });
    act(() => handle("Review").focus());
    await user.keyboard("{Alt>}{ArrowLeft}{/Alt}");
    expect(onColumnMove).toHaveBeenLastCalledWith({ column: "review", from: 2, to: 1 });
  });
});

describe("Kanban with lanes", () => {
  const lanes = [
    { id: "site", label: "On site" },
    { id: "office", label: "Office" },
  ];
  const start: Task[] = [
    { id: "a", column: "todo", lane: "site", title: "Level the floor" },
    { id: "b", column: "todo", lane: "office", title: "Call the plumber" },
    { id: "c", column: "doing", lane: "office", title: "Order the worktop" },
  ];
  const lane = (name: string) => screen.getByRole("group", { name });
  const cell = (name: string, of: string) =>
    within(within(lane(name)).getByRole("group", { name: of }))
      .queryAllByRole("listitem")
      .map((item) => item.querySelector("[data-slot=kanban-card-title]")?.textContent);

  it("draws each column once in every lane, and its header only at the top", () => {
    render(<Board lanes={lanes} start={start} />);
    expect(screen.getAllByRole("heading").map((heading) => heading.textContent)).toEqual([
      ...["To do", "In progress", "Review", "On site", "Office"],
    ]);
    expect(cell("On site", "To do")).toEqual(["Level the floor"]);
    expect(cell("Office", "To do")).toEqual(["Call the plumber"]);
    expect(within(lane("Office")).getByText("2 cards")).toBeInTheDocument();
  });

  it("offers the other columns of its lane, and the other lanes of its column", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(<Board lanes={lanes} start={start} onMove={onMove} />);
    expect(await menuOf(user, "Level the floor")).toEqual([
      ...["Move to In progress", "Move to Review", "Move to Office"],
    ]);
    await user.click(screen.getByRole("menuitem", { name: "Move to Office" }));
    expect(onMove).toHaveBeenCalledExactlyOnceWith({
      card: start[0],
      from: { column: "todo", lane: "site", index: 0, after: null },
      to: { column: "todo", lane: "office", index: 1, after: "b" },
    });
    expect(cell("Office", "To do")).toEqual(["Call the plumber", "Level the floor"]);
    await waitFor(() =>
      expect(said()).toBe("Level the floor, moved to To do, Office, position 2 of 2"),
    );
  });

  it("keeps a card in its lane with Alt and an arrow key", async () => {
    const user = userEvent.setup();
    render(<Board lanes={lanes} start={start} />);
    act(() => handle("Level the floor").focus());
    await user.keyboard("{Alt>}{ArrowRight}{ArrowRight}{/Alt}");
    await waitFor(() => expect(cell("On site", "Review")).toEqual(["Level the floor"]));
    // At the last column of its lane it stays, and doesn't go on to the first of the next.
    act(() => handle("Level the floor").focus());
    await user.keyboard("{Alt>}{ArrowRight}{/Alt}");
    expect(cell("On site", "Review")).toEqual(["Level the floor"]);
  });

  it("puts cards without a lane into one of their own, which takes no others", async () => {
    const user = userEvent.setup();
    render(
      <Board
        lanes={lanes}
        start={[...start, { id: "d", column: "todo", title: "Whose is this?" }]}
      />,
    );
    expect(cell("Other", "To do")).toEqual(["Whose is this?"]);
    expect(await menuOf(user, "Whose is this?")).toEqual(["Move to On site", "Move to Office"]);
    await user.click(screen.getByRole("menuitem", { name: "Move to Office" }));
    expect(screen.queryByRole("group", { name: "Other" })).toBeNull();
    expect(await menuOf(user, "Order the worktop")).not.toContain("Move to Other");
  });
});

describe("Kanban with columns that fold", () => {
  it("folds a column to a strip and back, and tells which are folded", async () => {
    const user = userEvent.setup();
    const onCollapsedChange = vi.fn();
    render(<Board collapsible onCollapsedChange={onCollapsedChange} />);
    const fold = screen.getByRole("button", { name: "Collapse To do" });
    expect(fold).toHaveAttribute("aria-expanded", "true");
    await user.click(fold);
    expect(onCollapsedChange).toHaveBeenLastCalledWith(["todo"]);
    expect(titles("To do")).toEqual([]);
    const unfold = screen.getByRole("button", { name: "Expand To do" });
    expect(unfold).toHaveAttribute("aria-expanded", "false");
    expect(unfold).toHaveFocus();
    await user.click(unfold);
    expect(onCollapsedChange).toHaveBeenLastCalledWith([]);
    expect(titles("To do")).toEqual(["Plaster the walls", "Buy the paint"]);
  });

  it("stays as its owner wants it, and folds nothing without collapsible", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Board collapsible collapsed={["todo"]} />);
    await user.click(screen.getByRole("button", { name: "Expand To do" }));
    expect(titles("To do")).toEqual([]);
    rerender(<Board collapsed={["todo"]} />);
    expect(titles("To do")).toEqual(["Plaster the walls", "Buy the paint"]);
  });

  it("moves a card into a folded column, whose button then has the focus", async () => {
    const user = userEvent.setup();
    render(<Board collapsible defaultCollapsed={["review"]} />);
    await user.click(handle("Buy the paint"));
    await user.click(await screen.findByRole("menuitem", { name: "Move to Review" }));
    expect(within(column("Review")).getByText("1 card")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Expand Review" })).toHaveFocus(),
    );
  });
});

describe("Kanban with a pointer", () => {
  beforeEach(layOut);

  it("moves a card to an empty column, and calls onMove once, at the end", () => {
    const onMove = vi.fn();
    render(<Board onMove={onMove} />);
    grab("plaster");
    over(2, 200);
    expect(itemOf("plaster")).toHaveAttribute("data-dragging");
    expect(column("Review")).toHaveAttribute("data-over");
    expect(onMove).not.toHaveBeenCalled();
    letGo();
    expect(onMove).toHaveBeenCalledExactlyOnceWith({
      card: tasks[0],
      from: { column: "todo", index: 0, after: null },
      to: { column: "review", index: 0, after: null },
    });
    expect(titles("Review")).toEqual(["Plaster the walls"]);
    expect(itemOf("plaster")).not.toHaveAttribute("data-dragging");
    expect(column("Review")).not.toHaveAttribute("data-over");
  });

  it("closes the gap in a column that the card has left again", () => {
    render(<Board />);
    grab("plaster");
    over(1, 60);
    expect(itemOf("cables").style.transform).toBe("translate(0px, 50px)");
    over(2, 60);
    expect(itemOf("cables").style.transform).toBe("");
    over(1, 60);
    expect(itemOf("cables").style.transform).toBe("translate(0px, 50px)");
    letGo();
    expect(titles("In progress")).toEqual(["Plaster the walls", "Pull the cables"]);
    expect(itemOf("cables").style.transform).toBe("");
  });

  it("closes it too when the card is in the next column before the board is drawn again", () => {
    render(<Board />);
    grab("plaster");
    act(() => {
      over(1, 60);
      over(2, 60);
    });
    expect(column("Review")).toHaveAttribute("data-over");
    expect(itemOf("cables").style.transform).toBe("");
  });

  it("dims a column that doesn't take the card, and leaves the card where it was", () => {
    const onMove = vi.fn();
    render(<Board onMove={onMove} canMove={(_, { column }) => column !== "review"} />);
    grab("plaster");
    over(2, 200);
    expect(column("Review")).toHaveAttribute("data-refused");
    expect(column("In progress")).not.toHaveAttribute("data-refused");
    letGo();
    expect(onMove).not.toHaveBeenCalled();
    expect(column("Review")).not.toHaveAttribute("data-refused");
  });

  it("puts what came in between in its place after the drop, below the same card", () => {
    render(<Board />);
    grab("plaster");
    over(1, 200);
    act(() =>
      setCards((now) => [
        { id: "new", column: "doing", title: "From somebody else" },
        ...now,
        { id: "last", column: "doing", title: "From somebody else, too" },
      ]),
    );
    expect(titles("In progress")).toEqual(["Pull the cables"]);
    expect(itemOf("plaster")).toHaveAttribute("data-dragging");
    letGo();
    expect(titles("In progress")).toEqual([
      ...["From somebody else", "Pull the cables", "Plaster the walls", "From somebody else, too"],
    ]);
  });

  it("moves nothing when the card is gone by the end, and says why", async () => {
    const onMove = vi.fn();
    render(<Board onMove={onMove} />);
    grab("plaster");
    over(1, 200);
    act(() => setCards((now) => now.filter(({ id }) => id !== "plaster")));
    letGo();
    expect(onMove).not.toHaveBeenCalled();
    expect(titles("To do")).toEqual(["Buy the paint"]);
    await waitFor(() =>
      expect(said()).toBe("The board has changed, so Plaster the walls was not moved"),
    );
  });

  it("puts the card back with Escape", () => {
    const onMove = vi.fn();
    render(<Board onMove={onMove} />);
    grab("plaster");
    over(1, 200);
    fireEvent.keyDown(window, { key: "Escape" });
    letGo();
    expect(onMove).not.toHaveBeenCalled();
    expect(titles("To do")).toEqual(["Plaster the walls", "Buy the paint"]);
  });
});

describe("Kanban with many cards", () => {
  it("draws fewer than 30 of 200 cards", () => {
    render(<Board start={many(200)} />);
    expect(screen.getAllByRole("listitem").length).toBeLessThan(30);
    expect(within(column("To do")).getByText("200 cards")).toBeInTheDocument();
  });

  it("draws no card again for a drag, a letter or a menu", async () => {
    layOut();
    // In columns that are short enough to draw all of them.
    const lots = Array.from({ length: 4 }, (_, at) => ({ id: `c${at}`, label: `Column ${at}` }));
    const start = many(240).map((task, at) => ({ ...task, column: `c${at % 4}` }));
    render(<Board columns={lots} start={start} onAdd={vi.fn()} />);
    expect(draws).toBe(240);
    grab("t0");
    over(1, 60);
    over(2, 160);
    over(3, 60);
    fireEvent.keyDown(window, { key: "Escape" });
    letGo();
    // The click that ends a drag is swallowed, and so is one right after it.
    await new Promise((done) => setTimeout(done, 80));
    const find = (selector: string) => document.querySelector(selector) as HTMLElement;
    fireEvent.click(find("[aria-label='Add a card to Column 0']"));
    fireEvent.change(find("textarea"), { target: { value: "Paint" } });
    expect(find("textarea")).toHaveValue("Paint");
    fireEvent.click(find("[aria-label='Move Task 5']"));
    await waitFor(() => expect(find("[role=menu]")).toBeInTheDocument());
    expect(draws).toBe(240);
  });
});

describe("KanbanAdd", () => {
  const button = () => screen.getByRole("button", { name: "Add a card to To do" });
  const field = () =>
    screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Add a card to To do" });

  it("adds with Enter, tells it, and stays for the next one", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<Board onAdd={onAdd} />);
    await user.click(button());
    expect(field()).toHaveFocus();
    await user.keyboard("  Buy a brush {Enter}");
    expect(onAdd).toHaveBeenCalledExactlyOnceWith("todo", "Buy a brush", undefined);
    await waitFor(() => expect(field()).toHaveValue(""));
    expect(field()).toHaveFocus();
    await waitFor(() => expect(said()).toBe("Added: Buy a brush"));
    await user.keyboard("{Enter}");
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it("closes with Escape and keeps the text, and Cancel throws it away", async () => {
    const user = userEvent.setup();
    const around = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: stands for a dialog that closes with Escape
      <div onKeyDown={around}>
        <Board onAdd={vi.fn()} />
      </div>,
    );
    await user.click(button());
    await user.keyboard("Half a");
    around.mockClear();
    await user.keyboard("{Escape}");
    expect(around).not.toHaveBeenCalled();
    expect(button()).toHaveFocus();
    await user.click(button());
    expect(field()).toHaveValue("Half a");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(button());
    expect(field()).toHaveValue("");
  });

  it("keeps the text until a promise is kept, and shows a refusal", async () => {
    const user = userEvent.setup();
    let refuse: (reason: Error) => void = () => {};
    const onAdd = vi.fn(() => new Promise((_, reject) => (refuse = reject)));
    render(<Board onAdd={onAdd} />);
    await user.click(button());
    await user.keyboard("Buy a brush{Enter}{Enter}");
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(field()).toHaveAttribute("readonly");
    await act(async () => refuse(new Error("offline")));
    expect(within(column("To do")).getByRole("alert")).toHaveTextContent(
      "That couldn't be added. Your text is still here.",
    );
    expect(field()).toHaveValue("Buy a brush");
    expect(field()).toHaveAccessibleDescription("That couldn't be added. Your text is still here.");
    await user.keyboard("es");
    expect(screen.queryByText(/couldn't be added/)).toBeNull();
  });

  it("makes one line of several, and adds nothing with the Enter that ends a word", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<Board onAdd={onAdd} />);
    await user.click(button());
    await user.paste("Buy\n  the\r\npaint");
    expect(field()).toHaveValue("Buy the paint");
    fireEvent.keyDown(field(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(field(), { key: "Enter", keyCode: 229 });
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("closes when the focus goes elsewhere, but not with something in it", async () => {
    const user = userEvent.setup();
    render(<Board onAdd={vi.fn()} />);
    await user.click(button());
    await user.click(handle("Pull the cables"));
    expect(button()).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await user.click(button());
    await user.keyboard("Half a");
    await user.click(handle("Pull the cables"));
    // The open menu hides the rest of the page from screen readers.
    expect(document.querySelector("textarea")).toHaveValue("Half a");
  });
});
