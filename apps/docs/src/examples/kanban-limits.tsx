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
  { id: "ready", label: "Ready" },
  { id: "doing", label: "In progress", limit: 3 },
  { id: "review", label: "In review", limit: 2 },
];

const tasks = [
  { id: "1", column: "doing", title: "Move the texts" },
  { id: "2", column: "doing", title: "Write the contact page again" },
  { id: "3", column: "doing", title: "Try the forms on a phone" },
  { id: "4", column: "doing", title: "Send the old addresses to the new pages" },
  { id: "5", column: "review", title: "Check that we may use every picture" },
  { id: "6", column: "ready", title: "Open it over a slow connection" },
  { id: "7", column: "ready", title: "Ask who still reads the newsletter" },
];

export default function KanbanLimits() {
  const [cards, setCards] = useState(tasks);

  return (
    <Kanban
      label="Website move"
      columns={columns}
      cards={cards}
      getCardLabel={(card) => card.title}
      onMove={(move) => setCards((now) => moveCard(now, move))}
      surface="outlined"
      columnWidth="minmax(13rem, 1fr)"
    >
      {(column, cards) => (
        <KanbanColumn value={column.id}>
          <KanbanColumnHeader />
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
