import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Kanban,
  KanbanAdd,
  KanbanCard,
  type KanbanCardData,
  KanbanCards,
  KanbanColumn,
  KanbanColumnHeader,
  type KanbanProps,
  moveCard,
  moveItem,
} from "glowyx-ui";
import { useState } from "react";

declare global {
  interface Window {
    /** What the board has told, as "card column:index". */
    told: string[];
  }
}
const tell = (what: string) => {
  window.told ??= [];
  window.told.push(what);
};

interface Task extends KanbanCardData {
  title: string;
}
const task = (id: string, column: string, title: string, lane?: string): Task => ({
  ...{ id, column, title, lane },
});

const three = [
  { id: "todo", label: "To do", limit: 5 },
  { id: "doing", label: "In progress" },
  { id: "done", label: "Done" },
];
const few = [
  task("floor", "todo", "Level the floor"),
  task("paint", "todo", "Buy the paint"),
  task("cables", "doing", "Pull the cables"),
  task("pipes", "doing", "Move the pipes"),
];

type BoardProps = Partial<KanbanProps<Task>> & {
  start?: Task[];
  adds?: boolean;
  /** Nothing in it can be moved. */
  still?: boolean;
};

function Board({ start = few, adds, still, ...props }: BoardProps) {
  const [cards, setCards] = useState(start);
  const [columns, setColumns] = useState(three);
  return (
    <Kanban<Task>
      label="Kitchen"
      columns={columns}
      cards={cards}
      getCardLabel={({ title }) => title}
      onMove={
        still
          ? undefined
          : (move) => {
              tell(`${move.card.id} ${move.to.column}:${move.to.index}`);
              setCards((now) => moveCard(now, move));
            }
      }
      columnWidth="220px"
      {...props}
      style={{ fontFamily: "Arial", ...props.style }}
      onColumnMove={
        props.onColumnMove && (({ from, to }) => setColumns((now) => moveItem(now, from, to)))
      }
    >
      {(column, cards) => (
        <KanbanColumn value={column.id}>
          <KanbanColumnHeader tone="info" />
          <KanbanCards>
            {cards.map(({ id, title }) => (
              <KanbanCard key={id} value={id} title={title}>
                <span>A line below</span>
              </KanbanCard>
            ))}
          </KanbanCards>
          {adds && (
            <KanbanAdd
              onAdd={(column, title) => setCards((now) => [...now, task(title, column, title)])}
            />
          )}
        </KanbanColumn>
      )}
    </Kanban>
  );
}

export function Basic() {
  return (
    <main style={{ padding: 20 }}>
      <Board onCardOpen={({ id }) => tell(`open ${id}`)} adds />
    </main>
  );
}

export function Folding() {
  return (
    <main style={{ padding: 20 }}>
      <Board collapsible defaultCollapsed={["done"]} onColumnMove={() => {}} />
    </main>
  );
}

const long = Array.from({ length: 300 }, (_, at) => task(`t${at}`, "todo", `Task ${at}`));

export function Long() {
  return (
    <main style={{ padding: 20 }}>
      <Board start={[...long, ...few.slice(2)]} style={{ height: 500 }} />
    </main>
  );
}

const lanes = ["Site", "Office", "Garden", "Roof"].map((label) => ({ id: label, label }));

export function Lanes() {
  return (
    <main style={{ padding: 20 }}>
      <Board
        lanes={lanes}
        style={{ height: 360 }}
        start={lanes.flatMap(({ id }) => [
          task(`${id}1`, "todo", `${id}, first`, id),
          task(`${id}2`, "todo", `${id}, second`, id),
        ])}
      />
    </main>
  );
}

export function Still() {
  return (
    <main style={{ padding: 20 }}>
      <a href="#before">Before</a>
      <Board still start={[...long.slice(0, 40), ...few.slice(2)]} style={{ height: 300 }} />
      <a href="#after">After</a>
    </main>
  );
}

export function InDialog() {
  return (
    <main style={{ padding: 20 }}>
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent style={{ maxWidth: 900, width: 900 }}>
          <DialogTitle>The board</DialogTitle>
          <Board adds />
        </DialogContent>
      </Dialog>
    </main>
  );
}
