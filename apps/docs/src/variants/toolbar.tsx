import {
  Toolbar,
  ToolbarButton,
  ToolbarSeparator,
  ToolbarToggle,
  ToolbarToggleGroup,
} from "glowyx-ui";
import { BoldIcon, ItalicIcon, LinkIcon, ListIcon, QuoteIcon, UndoIcon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type toolbar from "../content/items/toolbar.ts";

export default function ToolbarVariant({
  variant,
  size,
  orientation,
  overflow,
}: CombinationOf<typeof toolbar>) {
  return (
    // Too narrow, or too low, for all the tools.
    <div className={orientation === "vertical" ? "h-48" : "w-52"}>
      <Toolbar
        label={`${variant}, ${size}, ${orientation}, ${overflow}`}
        variant={variant}
        size={size}
        orientation={orientation}
        overflow={overflow}
      >
        <ToolbarToggleGroup label="Style" multiple defaultValue={["bold"]}>
          <ToolbarToggle value="bold" tooltip="Bold">
            <BoldIcon />
          </ToolbarToggle>
          <ToolbarToggle value="italic" tooltip="Italic">
            <ItalicIcon />
          </ToolbarToggle>
        </ToolbarToggleGroup>
        <ToolbarSeparator />
        <ToolbarButton tooltip="Link">
          <LinkIcon />
        </ToolbarButton>
        <ToolbarButton tooltip="List">
          <ListIcon />
        </ToolbarButton>
        <ToolbarButton tooltip="Quote">
          <QuoteIcon />
        </ToolbarButton>
        <ToolbarButton tooltip="Undo" disabled>
          <UndoIcon />
        </ToolbarButton>
      </Toolbar>
    </div>
  );
}
