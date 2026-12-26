import {
  AnimatedCopyIcon,
  AnimatedEditIcon,
  AnimatedMoreIcon,
  AnimatedTrashIcon,
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "glowyx-ui";

export default function AnimatedActionsMenu() {
  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline" />}>
        <AnimatedMoreIcon />
        Recipe
      </MenuTrigger>
      <MenuContent>
        <MenuItem>
          <AnimatedEditIcon />
          Rename
        </MenuItem>
        <MenuItem>
          <AnimatedCopyIcon />
          Make a copy
        </MenuItem>
        <MenuSeparator />
        <MenuItem variant="destructive">
          <AnimatedTrashIcon />
          Delete
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
