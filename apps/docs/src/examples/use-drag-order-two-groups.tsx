"use client";

import {
  Button,
  type DragOrderMove,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  useDragOrder,
} from "glowyx-ui";
import { GripVertical } from "lucide-react";
import { useState } from "react";

const names: Record<string, string> = {
  tent: "Tent",
  stove: "Camping stove",
  map: "Map of the coast",
  torch: "Head torch",
  rope: "Ten metres of rope",
  mugs: "Two mugs",
};

interface List {
  id: string;
  label: string;
  items: string[];
}

function apply(lists: List[], { item, to }: DragOrderMove) {
  return lists.map((list) => {
    const items = list.items.filter((id) => id !== item);
    if (list.id === to.group) items.splice(to.index, 0, item);
    return { ...list, items };
  });
}

export default function UseDragOrderTwoGroups() {
  const [lists, setLists] = useState<List[]>([
    { id: "shelf", label: "Shelf", items: ["stove", "map", "torch", "mugs"] },
    { id: "backpack", label: "Backpack", items: ["tent", "rope"] },
  ]);
  const { groupProps, itemProps, handleProps, moves, region } = useDragOrder({
    groups: lists,
    itemLabel: (id) => names[id] ?? id,
    onMove: (move) => setLists((now) => apply(now, move)),
  });

  return (
    <div className="grid w-full max-w-xl gap-4 sm:grid-cols-2">
      {lists.map(({ id: list, label, items }) => (
        <section key={list} className="flex flex-col gap-2">
          <h3 id={`list-${list}`} className="font-medium text-sm">
            {label}
          </h3>
          <ul
            {...groupProps(list)}
            aria-labelledby={`list-${list}`}
            className="flex min-h-32 flex-1 flex-col gap-2 rounded-xl border border-border border-dashed p-2 data-over:border-primary data-over:bg-muted"
          >
            {items.map((id) => (
              <li
                key={id}
                {...itemProps(id)}
                className="flex items-center gap-2 rounded-lg border border-border bg-card p-1.5 text-card-foreground text-sm data-dragging:shadow-lg"
              >
                <Menu>
                  <MenuTrigger
                    render={<Button variant="ghost" size="icon-sm" className="cursor-grab" />}
                    {...handleProps(id)}
                  >
                    <GripVertical aria-hidden="true" />
                  </MenuTrigger>
                  <MenuContent>
                    {moves(id).map(({ key, label, run }) => (
                      <MenuItem key={key} onClick={run}>
                        {label}
                      </MenuItem>
                    ))}
                  </MenuContent>
                </Menu>
                {names[id]}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {region}
    </div>
  );
}
