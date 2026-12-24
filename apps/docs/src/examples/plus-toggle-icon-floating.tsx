import { Button, Menu, MenuContent, MenuItem, MenuTrigger, PlusToggleIcon } from "glowyx-ui";

export default function PlusToggleIconFloating() {
  return (
    <Menu>
      <MenuTrigger
        render={<Button size="icon-lg" aria-label="Add" className="rounded-full shadow-lg" />}
      >
        <PlusToggleIcon to="cross" size="lg" />
      </MenuTrigger>
      <MenuContent side="top">
        <MenuItem>Note</MenuItem>
        <MenuItem>Photo</MenuItem>
        <MenuItem>Reminder</MenuItem>
      </MenuContent>
    </Menu>
  );
}
