"use client";

import {
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  moveItem,
  useDragOrder,
} from "glowyx-ui";
import { GripVertical } from "lucide-react";
import { useState } from "react";

const steps: Record<string, { title: string; note: string }> = {
  soak: { title: "Soak the beans", note: "Overnight, in twice as much water." },
  onions: { title: "Fry the onions", note: "Slowly, until they are golden." },
  spices: { title: "Toast the spices", note: "A minute is enough." },
  simmer: { title: "Let it simmer", note: "An hour with the lid on. Stir now and then." },
  salt: { title: "Add salt and lemon", note: "Only at the end." },
};

export default function UseDragOrderList() {
  const [order, setOrder] = useState(["onions", "soak", "simmer", "spices", "salt"]);
  const { groupProps, itemProps, handleProps, moves, region } = useDragOrder({
    groups: [{ id: "steps", items: order }],
    itemLabel: (id) => steps[id]?.title ?? id,
    onMove: ({ from, to }) => setOrder((now) => moveItem(now, from.index, to.index)),
  });

  return (
    <div className="w-full max-w-sm">
      <ol {...groupProps("steps")} aria-label="Steps of the recipe" className="grid gap-2">
        {order.map((id) => (
          <li
            key={id}
            {...itemProps(id)}
            className="flex items-center gap-2 rounded-lg border border-border bg-card p-2 text-card-foreground data-dragging:border-primary data-dragging:shadow-lg"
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
            <div className="min-w-0 text-sm">
              <p className="font-medium">{steps[id]?.title}</p>
              <p className="text-muted-foreground">{steps[id]?.note}</p>
            </div>
          </li>
        ))}
      </ol>
      {region}
    </div>
  );
}
