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
  { id: "paid", label: "Paid" },
  { id: "packed", label: "Packed" },
  { id: "sent", label: "Sent" },
];
const stepOf = (id: string) => columns.findIndex((column) => column.id === id);

const orders = [
  { id: "2041", column: "paid", customer: "Ada Berg", goods: "2 lamps, 1 rug" },
  { id: "2042", column: "paid", customer: "Tendai Muroyi", goods: "1 armchair" },
  { id: "2039", column: "packed", customer: "Bo Ek", goods: "6 plates" },
  { id: "2036", column: "sent", customer: "Linh Đặng", goods: "1 desk" },
];

export default function KanbanOneWay() {
  const [cards, setCards] = useState(orders);

  return (
    <Kanban
      label="Orders"
      columns={columns}
      cards={cards}
      getCardLabel={(card) => `order ${card.id}`}
      canMove={(card, to) => stepOf(to.column) > stepOf(card.column)}
      onMove={(move) => setCards((now) => moveCard(now, move))}
      columnWidth="minmax(12rem, 1fr)"
    >
      {(column, cards) => (
        <KanbanColumn value={column.id}>
          <KanbanColumnHeader />
          <KanbanCards>
            {cards.map(({ id, customer, goods }) => (
              <KanbanCard key={id} value={id} title={`Order ${id}`} href={`#order-${id}`}>
                <p className="text-muted-foreground">
                  {customer}: {goods}
                </p>
              </KanbanCard>
            ))}
          </KanbanCards>
        </KanbanColumn>
      )}
    </Kanban>
  );
}
