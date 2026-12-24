"use client";

import {
  SegmentedControl,
  SegmentedControlItem,
  SelectionBar,
  SelectionBarAction,
  SelectionBarActions,
  SelectionBarClear,
  SelectionBarCount,
  Toggle,
  ToggleGroup,
} from "glowyx-ui";
import {
  ArchiveIcon,
  CopyIcon,
  DownloadIcon,
  FolderInputIcon,
  Share2Icon,
  TagIcon,
  Trash2Icon,
} from "lucide-react";
import { useState } from "react";

const pictures = ["Harbour", "Dunes", "Forest", "Bridge", "Market", "Lighthouse"];
const actions = [
  { name: "Share", icon: <Share2Icon /> },
  { name: "Move", icon: <FolderInputIcon /> },
  { name: "Copy", icon: <CopyIcon /> },
  { name: "Tag", icon: <TagIcon /> },
  { name: "Download", icon: <DownloadIcon /> },
  { name: "Archive", icon: <ArchiveIcon /> },
];

export default function SelectionBarOverflow() {
  const [width, setWidth] = useState("Panel");
  const [selected, setSelected] = useState(["Dunes", "Bridge"]);
  const clear = () => setSelected([]);

  return (
    <div className="flex w-full max-w-2xl flex-col items-start gap-5">
      <SegmentedControl aria-label="Width" value={width} onValueChange={setWidth}>
        <SegmentedControlItem value="Panel">Panel</SegmentedControlItem>
        <SegmentedControlItem value="Page">Page</SegmentedControlItem>
      </SegmentedControl>
      <div className={width === "Panel" ? "min-h-44 w-72 max-w-full" : "min-h-44 w-full"}>
        <ToggleGroup
          multiple
          aria-label="Pictures"
          value={selected}
          onValueChange={setSelected}
          className="flex w-full flex-wrap"
        >
          {pictures.map((name) => (
            <Toggle key={name} value={name}>
              {name}
            </Toggle>
          ))}
        </ToggleGroup>
        <SelectionBar count={selected.length} onClear={clear}>
          <SelectionBarCount />
          <SelectionBarActions>
            {actions.map(({ name, icon }) => (
              <SelectionBarAction key={name} icon={icon} onClick={clear}>
                {name}
              </SelectionBarAction>
            ))}
            <SelectionBarAction
              icon={<Trash2Icon />}
              variant="destructive"
              shortcut="Del"
              onClick={clear}
            >
              Delete
            </SelectionBarAction>
          </SelectionBarActions>
          <SelectionBarClear />
        </SelectionBar>
      </div>
    </div>
  );
}
