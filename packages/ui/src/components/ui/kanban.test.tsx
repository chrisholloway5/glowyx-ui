import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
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
};
let setCards: (next: Task[] | ((now: Task[]) => Task[])) => void;
let draws = 0;

function Words({ children }: { children: string }) {
  draws += 1;
  return <p>{children}</p>;
}

function Board({ start = tasks, stubborn = false, onMove, onAdd, ...props }: BoardProps) {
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
          <KanbanColumnHeader />
          <KanbanCards>
            {cards.map((card) => (
              <KanbanCard key={card.id} value={card.id} title={card.title}>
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
    .map((item) => item.querySelector("[data-slot=kanban-card-title]")?.textContent);
const handle = (title: string) => screen.getByRole("button", { name: `Move ${title}` });
const said = () =>
  [...document.querySelectorAll("[data-slot=announcer]")].map((one) => one.textContent).join("");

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
});
