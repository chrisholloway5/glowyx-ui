"use client";

import {
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Toolbar,
  ToolbarButton,
  ToolbarSeparator,
  ToolbarToggle,
} from "glowyx-ui";
import {
  BoldIcon,
  ChevronDownIcon,
  ImageIcon,
  ItalicIcon,
  MinusIcon,
  PlusIcon,
  TableIcon,
} from "lucide-react";

const styles = [
  { value: "text", label: "Text" },
  { value: "title", label: "Title" },
  { value: "heading", label: "Heading" },
  { value: "quote", label: "Quote" },
];

export default function ToolbarWithMenus() {
  return (
    <Toolbar label="Page" variant="floating">
      <Select items={styles} defaultValue="heading">
        <ToolbarButton
          tooltip="Paragraph style"
          render={<SelectTrigger variant="plain" className="w-28 justify-between" />}
        >
          <SelectValue />
        </ToolbarButton>
        <SelectContent>
          {styles.map(({ value, label }) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <ToolbarSeparator />
      <ToolbarToggle tooltip="Bold" shortcut="mod+b">
        <BoldIcon />
      </ToolbarToggle>
      <ToolbarToggle tooltip="Italic" shortcut="mod+i">
        <ItalicIcon />
      </ToolbarToggle>
      <ToolbarSeparator />
      <Menu>
        <ToolbarButton render={<MenuTrigger />}>
          <PlusIcon />
          Insert
          <ChevronDownIcon className="size-3.5" />
        </ToolbarButton>
        <MenuContent>
          <MenuItem>
            <ImageIcon />
            Picture
          </MenuItem>
          <MenuItem>
            <TableIcon />
            Table
          </MenuItem>
          <MenuItem>
            <MinusIcon />
            Line
          </MenuItem>
        </MenuContent>
      </Menu>
    </Toolbar>
  );
}
