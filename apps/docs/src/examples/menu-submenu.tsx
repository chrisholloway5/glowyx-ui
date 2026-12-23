import {
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuSub,
  MenuSubTrigger,
  MenuTrigger,
} from "glowyx-ui";

export default function MenuSubmenu() {
  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline" />}>Share</MenuTrigger>
      <MenuContent>
        <MenuItem>Copy link</MenuItem>
        <MenuSub>
          <MenuSubTrigger>Send to</MenuSubTrigger>
          <MenuContent>
            <MenuItem>Email</MenuItem>
            <MenuItem>Messages</MenuItem>
          </MenuContent>
        </MenuSub>
      </MenuContent>
    </Menu>
  );
}
