"use client";

import {
  Kanban,
  KanbanAdd,
  KanbanCard,
  KanbanCards,
  KanbanColumn,
  KanbanColumnHeader,
  moveCard,
} from "glowyx-ui";
import { useState } from "react";

const columns = [
  { id: "idea", label: "Ideas" },
  { id: "next", label: "Next" },
  { id: "now", label: "Now" },
];

const start = [
  { id: "a", column: "idea", title: "A walk along the old railway" },
  { id: "b", column: "idea", title: "Mushrooms, with somebody who knows them" },
  { id: "c", column: "now", title: "Book the hut by the lake" },
];

export default function KanbanAddCards() {
  const [cards, setCards] = useState(start);

  return (
    <Kanban
      label="Autumn trips"
      columns={columns}
      cards={cards}
      getCardLabel={(card) => card.title}
      onMove={(move) => setCards((now) => moveCard(now, move))}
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
          <KanbanAdd
            onAdd={(column, title) =>
              setCards((now) => [...now, { id: crypto.randomUUID(), column, title }])
            }
          />
        </KanbanColumn>
      )}
    </Kanban>
  );
}
