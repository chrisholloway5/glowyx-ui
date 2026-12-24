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
import { Ellipsis } from "lucide-react";
import { useState } from "react";

const paints: Record<string, { name: string; color: string }> = {
  chalk: { name: "Chalk", color: "#ece7dc" },
  clay: { name: "Clay", color: "#b9785a" },
  moss: { name: "Moss", color: "#74825a" },
  slate: { name: "Slate", color: "#56636f" },
  rust: { name: "Rust", color: "#94452b" },
  straw: { name: "Straw", color: "#d9b968" },
  plum: { name: "Plum", color: "#643f5b" },
};

export default function UseDragOrderGrid() {
  const [order, setOrder] = useState(Object.keys(paints));
  const { groupProps, itemProps, handleProps, moves, region } = useDragOrder({
    groups: [{ id: "paints", items: order }],
    orientation: "grid",
    // The whole tile can be dragged. A finger rests on it for a moment first.
    grab: "item",
    itemLabel: (id) => paints[id]?.name ?? id,
    onMove: ({ from, to }) => setOrder((now) => moveItem(now, from.index, to.index)),
  });

  return (
    <div className="w-full max-w-md">
      <ul
        {...groupProps("paints")}
        aria-label="Paints"
        className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-3"
      >
        {order.map((id) => (
          <li
            key={id}
            {...itemProps(id)}
            className="cursor-grab overflow-hidden rounded-xl border border-border bg-card text-card-foreground data-dragging:shadow-lg"
          >
            <div
              className="h-16 forced-color-adjust-none"
              style={{ backgroundColor: paints[id]?.color }}
            />
            <div className="flex items-center justify-between py-1 ps-3 pe-1 text-sm">
              {paints[id]?.name}
              <Menu>
                <MenuTrigger
                  render={<Button variant="ghost" size="icon-sm" />}
                  {...handleProps(id)}
                >
                  <Ellipsis aria-hidden="true" />
                </MenuTrigger>
                <MenuContent>
                  {moves(id).map(({ key, label, run }) => (
                    <MenuItem key={key} onClick={run}>
                      {label}
                    </MenuItem>
                  ))}
                </MenuContent>
              </Menu>
            </div>
          </li>
        ))}
      </ul>
      {region}
    </div>
  );
}
