import {
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuShortcut,
  MenuTrigger,
} from "glowyx-ui";

export default function MenuBasic() {
  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline" />}>Options</MenuTrigger>
      <MenuContent>
        <MenuItem>
          Edit <MenuShortcut>⌘E</MenuShortcut>
        </MenuItem>
        <MenuItem>
          Duplicate <MenuShortcut>⌘D</MenuShortcut>
        </MenuItem>
        <MenuSeparator />
        <MenuItem>Archive</MenuItem>
        <MenuItem variant="destructive">Delete</MenuItem>
      </MenuContent>
    </Menu>
  );
}
