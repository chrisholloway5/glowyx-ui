import { Kanban, KanbanCard, KanbanCards, KanbanColumn, KanbanColumnHeader } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type kanban from "../content/items/kanban.ts";

const teams = [
  { id: "site", label: "On site" },
  { id: "office", label: "In the office" },
];

const tasks = [
  { id: "1", lane: "site", column: "doing", title: "Level the floor", note: "Tomasz" },
  { id: "2", lane: "office", column: "doing", title: "Order the worktop", note: "Ada" },
  { id: "3", lane: "site", column: "done", title: "Move the pipes", note: "Yusuf" },
];

export default function KanbanVariant({ lanes, state, ...props }: CombinationOf<typeof kanban>) {
  return (
    <Kanban
      {...props}
      label={`Kitchen, ${Object.values(props).join(", ")}, lanes ${lanes}, ${state}`}
      columns={[
        { id: "doing", label: "In progress", limit: state === "over-limit" ? 1 : undefined },
        { id: "done", label: "Done" },
      ]}
      cards={tasks}
      lanes={lanes === "on" ? teams : undefined}
      getCardLabel={(card) => card.title}
      // Where nobody keeps the order, a card that is let go glides back.
      onMove={() => {}}
      loading={state === "loading"}
      className="w-96 max-w-full"
    >
      {(column, cards) => (
        <KanbanColumn value={column.id}>
          <KanbanColumnHeader tone={column.id === "done" ? "success" : "info"} />
          <KanbanCards>
            {cards.map(({ id, title, note }) => (
              <KanbanCard key={id} value={id} title={title}>
                <span className="text-muted-foreground">{note}</span>
              </KanbanCard>
            ))}
          </KanbanCards>
        </KanbanColumn>
      )}
    </Kanban>
  );
}
