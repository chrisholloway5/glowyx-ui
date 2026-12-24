"use client";

import { Button, Menu, MenuContent, MenuItem, MenuTrigger, useOverflowItems } from "glowyx-ui";
import { EllipsisIcon } from "lucide-react";

const actions = ["Preview", "Duplicate", "Share a link", "Export as PDF", "Publish"];
const main = actions.indexOf("Publish");

export default function UseOverflowItemsPriority() {
  const { ref, itemRef, moreRef, hidden } = useOverflowItems({
    count: actions.length,
    // Publish stays, however narrow the row gets. The others go from the end.
    priority: (index) => (index === main ? Number.POSITIVE_INFINITY : 0),
  });
  return (
    <div className="w-full max-w-sm">
      <div ref={ref} className="flex gap-2 overflow-clip rounded-lg border border-border p-2">
        {actions.map((action, index) => (
          <Button
            key={action}
            ref={itemRef(index)}
            variant={index === main ? "default" : "outline"}
            size="sm"
          >
            {action}
          </Button>
        ))}
        {hidden.size > 0 && (
          <Menu>
            <MenuTrigger
              ref={moreRef}
              render={<Button variant="ghost" size="icon-sm" aria-label="More actions" />}
            >
              <EllipsisIcon aria-hidden="true" />
            </MenuTrigger>
            <MenuContent align="end">
              {[...hidden].map((index) => (
                <MenuItem key={actions[index]}>{actions[index]}</MenuItem>
              ))}
            </MenuContent>
          </Menu>
        )}
      </div>
    </div>
  );
}
