"use client";

import {
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  OverflowList,
  Slider,
  SliderLabel,
} from "glowyx-ui";
import {
  Archive,
  Ellipsis,
  FolderInput,
  Forward,
  type LucideIcon,
  Printer,
  Reply,
  Trash2,
} from "lucide-react";
import { useState } from "react";

interface Action {
  name: string;
  icon: LucideIcon;
}

const actions: Action[] = [
  { name: "Reply", icon: Reply },
  { name: "Forward", icon: Forward },
  { name: "Archive", icon: Archive },
  { name: "Move", icon: FolderInput },
  { name: "Print", icon: Printer },
  { name: "Delete", icon: Trash2 },
];

export default function OverflowListActions() {
  const [width, setWidth] = useState(65);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <div className="rounded-xl border border-border p-2" style={{ width: `${width}%` }}>
        <OverflowList
          items={actions}
          getKey={({ name }) => name}
          role="group"
          aria-label="This message"
          gap={1}
          more={(hidden) => (
            <Menu>
              <MenuTrigger
                render={<Button variant="ghost" size="icon-sm" />}
                aria-label={`${hidden.length} more actions`}
              >
                <Ellipsis aria-hidden="true" />
              </MenuTrigger>
              <MenuContent align="end">
                {hidden.map(({ name, icon: Icon }) => (
                  <MenuItem key={name}>
                    <Icon aria-hidden="true" />
                    {name}
                  </MenuItem>
                ))}
              </MenuContent>
            </Menu>
          )}
        >
          {({ name, icon: Icon }) => (
            <Button variant="ghost" size="sm">
              <Icon aria-hidden="true" />
              {name}
            </Button>
          )}
        </OverflowList>
      </div>
      <Slider value={width} onValueChange={setWidth} min={25} max={100} className="max-w-xs">
        <SliderLabel>Width of the row</SliderLabel>
      </Slider>
    </div>
  );
}
