"use client";

import {
  Button,
  Kanban,
  KanbanCard,
  KanbanCards,
  KanbanColumn,
  KanbanColumnHeader,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  moveCard,
  moveItem,
} from "glowyx-ui";
import { Ellipsis } from "lucide-react";
import { useState } from "react";

const tasks = [
  { id: "1", column: "draft", title: "How we roast our coffee" },
  { id: "2", column: "draft", title: "Five questions for a beekeeper" },
  { id: "3", column: "edit", title: "What the river carried away" },
  { id: "4", column: "out", title: "A day in the bakery" },
  { id: "5", column: "out", title: "The last ferry" },
];

export default function KanbanColumns() {
  const [columns, setColumns] = useState([
    { id: "draft", label: "Drafts" },
    { id: "edit", label: "With the editor" },
    { id: "out", label: "Published" },
  ]);
  const [cards, setCards] = useState(tasks);

  return (
    <Kanban
      label="Articles"
      columns={columns}
      cards={cards}
      getCardLabel={(card) => card.title}
      onMove={(move) => setCards((now) => moveCard(now, move))}
      onColumnMove={({ from, to }) => setColumns((now) => moveItem(now, from, to))}
      collapsible
      defaultCollapsed={["out"]}
      columnWidth="minmax(14rem, 1fr)"
    >
      {(column, cards) => (
        <KanbanColumn value={column.id}>
          <KanbanColumnHeader>
            <Menu>
              <MenuTrigger
                render={
                  <Button variant="ghost" size="icon-sm" aria-label={`More for ${column.label}`} />
                }
              >
                <Ellipsis aria-hidden="true" />
              </MenuTrigger>
              <MenuContent align="end">
                <MenuItem
                  onClick={() => setCards((now) => now.filter((card) => card.column !== column.id))}
                >
                  Clear the column
                </MenuItem>
              </MenuContent>
            </Menu>
          </KanbanColumnHeader>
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
