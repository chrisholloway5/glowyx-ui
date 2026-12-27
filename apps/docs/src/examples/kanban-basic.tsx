"use client";

import {
  Badge,
  Kanban,
  KanbanCard,
  KanbanCards,
  KanbanColumn,
  KanbanColumnHeader,
  moveCard,
} from "glowyx-ui";
import { useState } from "react";

const columns = [
  { id: "todo", label: "To do", tone: "default" },
  { id: "doing", label: "In progress", tone: "info" },
  { id: "done", label: "Done", tone: "success" },
] as const;

const tasks = [
  { id: "KIT-7", column: "doing", title: "Pull the new cables", area: "Electrics", due: "17 June" },
  { id: "KIT-9", column: "todo", title: "Plaster the walls", area: "Site", due: "22 June" },
  {
    id: "KIT-20",
    column: "todo",
    title:
      "Have the worktop measured, cut and carried up three floors through a staircase that is too narrow for it",
    area: "Stone",
    due: "3 July",
  },
  { id: "KIT-11", column: "doing", title: "Level the floor", area: "Site", due: "19 June" },
  { id: "KIT-22", column: "todo", title: "Tile the splashback", area: "Site", due: "9 July" },
  { id: "KIT-6", column: "done", title: "Move the water pipes", area: "Plumbing", due: "12 June" },
];

export default function KanbanBasic() {
  const [cards, setCards] = useState(tasks);

  return (
    <Kanban
      label="Kitchen fit-out"
      columns={columns}
      cards={cards}
      getCardLabel={(card) => card.title}
      onMove={(move) => setCards((now) => moveCard(now, move))}
      columnWidth="minmax(13rem, 1fr)"
    >
      {(column, cards) => (
        <KanbanColumn value={column.id}>
          <KanbanColumnHeader tone={column.tone} />
          <KanbanCards>
            {cards.map(({ id, title, area, due }) => (
              <KanbanCard key={id} value={id} title={title}>
                <div className="flex items-center justify-between gap-2 text-muted-foreground text-xs">
                  {due}
                  <Badge variant="outline">{area}</Badge>
                </div>
              </KanbanCard>
            ))}
          </KanbanCards>
        </KanbanColumn>
      )}
    </Kanban>
  );
}
