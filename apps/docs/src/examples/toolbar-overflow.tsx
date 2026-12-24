"use client";

import {
  Slider,
  SliderLabel,
  Toolbar,
  ToolbarButton,
  ToolbarSeparator,
  ToolbarToggle,
  ToolbarToggleGroup,
} from "glowyx-ui";
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BoldIcon,
  ImageIcon,
  ItalicIcon,
  RedoIcon,
  StrikethroughIcon,
  UnderlineIcon,
  UndoIcon,
} from "lucide-react";
import { useState } from "react";

export default function ToolbarOverflow() {
  const [width, setWidth] = useState(60);
  return (
    <div className="flex w-full max-w-lg flex-col gap-6">
      <div style={{ width: `${width}%` }}>
        <Toolbar label="Letter" variant="framed" overflow="menu">
          <ToolbarButton tooltip="Undo" shortcut="mod+z">
            <UndoIcon />
          </ToolbarButton>
          <ToolbarButton tooltip="Redo" shortcut="mod+shift+z" disabled>
            <RedoIcon />
          </ToolbarButton>
          <ToolbarSeparator />
          <ToolbarToggle tooltip="Bold" shortcut="mod+b" priority={1} defaultPressed>
            <BoldIcon />
          </ToolbarToggle>
          <ToolbarToggle tooltip="Italic" shortcut="mod+i" priority={1}>
            <ItalicIcon />
          </ToolbarToggle>
          <ToolbarToggle tooltip="Underline" shortcut="mod+u">
            <UnderlineIcon />
          </ToolbarToggle>
          <ToolbarToggle tooltip="Strikethrough">
            <StrikethroughIcon />
          </ToolbarToggle>
          <ToolbarSeparator />
          <ToolbarToggleGroup label="Alignment" defaultValue={["left"]}>
            <ToolbarToggle value="left" tooltip="Left">
              <AlignLeftIcon />
            </ToolbarToggle>
            <ToolbarToggle value="center" tooltip="Centre">
              <AlignCenterIcon />
            </ToolbarToggle>
            <ToolbarToggle value="right" tooltip="Right">
              <AlignRightIcon />
            </ToolbarToggle>
          </ToolbarToggleGroup>
          <ToolbarSeparator />
          <ToolbarButton>
            <ImageIcon />
            Picture
          </ToolbarButton>
        </Toolbar>
      </div>
      <Slider value={width} onValueChange={setWidth} min={30} max={100} className="max-w-xs">
        <SliderLabel>Width of the window</SliderLabel>
      </Slider>
    </div>
  );
}
