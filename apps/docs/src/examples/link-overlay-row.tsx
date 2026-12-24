"use client";

import { Button, LinkArea, LinkOverlay, Menu, MenuContent, MenuItem, MenuTrigger } from "glowyx-ui";
import { Ellipsis } from "lucide-react";

const projects = [
  { id: "bridge", name: "Footbridge over the Alda", changed: "Changed on Monday" },
  { id: "library", name: "Library, second floor", changed: "Changed in October" },
];

export default function LinkOverlayRow() {
  return (
    <ul className="w-full max-w-md divide-y divide-border rounded-lg border border-border">
      {projects.map(({ id, name, changed }) => (
        <LinkArea
          key={id}
          render={<li />}
          className="flex items-center gap-3 px-4 py-3 hover:bg-muted first:rounded-t-lg last:rounded-b-lg"
        >
          <div className="min-w-0 flex-1">
            <LinkOverlay href={`#${id}`} className="font-medium">
              {name}
            </LinkOverlay>
            <p className="text-muted-foreground text-sm">{changed}</p>
          </div>
          <Menu>
            <MenuTrigger
              render={<Button variant="ghost" size="icon" aria-label={`Actions for ${name}`} />}
            >
              <Ellipsis />
            </MenuTrigger>
            <MenuContent align="end">
              <MenuItem>Rename</MenuItem>
              <MenuItem>Archive</MenuItem>
            </MenuContent>
          </Menu>
        </LinkArea>
      ))}
    </ul>
  );
}
