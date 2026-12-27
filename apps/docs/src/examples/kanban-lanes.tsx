"use client";

import {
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

const teams = [
  { id: "stalls", label: "Stalls" },
  { id: "music", label: "Music and shows" },
  { id: "safety", label: "Safety" },
];

const tasks = [
  { id: "1", lane: "stalls", column: "doing", title: "Write to the stallholders" },
  { id: "2", lane: "stalls", column: "doing", title: "Draw a plan of the stalls" },
  { id: "3", lane: "stalls", column: "done", title: "Hire two tents and forty tables" },
  { id: "4", lane: "music", column: "done", title: "Find a band that needs no electricity" },
  { id: "5", lane: "music", column: "todo", title: "Print the posters" },
  { id: "6", lane: "safety", column: "todo", title: "Arrange first aid" },
  { id: "7", lane: "safety", column: "doing", title: "Ask the council to close the road" },
];

export default function KanbanLanes() {
  const [cards, setCards] = useState(tasks);

  return (
    <Kanban
      label="Village fair"
      columns={columns}
      cards={cards}
      lanes={teams}
      getCardLabel={(card) => card.title}
      onMove={(move) => setCards((now) => moveCard(now, move))}
      size="sm"
      columnWidth="minmax(13rem, 1fr)"
    >
      {(column, cards) => (
        <KanbanColumn value={column.id}>
          <KanbanColumnHeader tone={column.tone} />
          <KanbanCards>
            {cards.map(({ id, title }) => (
              <KanbanCard key={id} value={id} title={title} />
            ))}
          </KanbanCards>
        </KanbanColumn>
      )}
    </Kanban>
  );
}
