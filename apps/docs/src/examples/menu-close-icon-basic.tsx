import { Button, Menu, MenuCloseIcon, MenuContent, MenuItem, MenuTrigger } from "glowyx-ui";

export default function MenuCloseIconBasic() {
  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline" size="icon" aria-label="Menu" />}>
        <MenuCloseIcon />
      </MenuTrigger>
      <MenuContent>
        <MenuItem>Orders</MenuItem>
        <MenuItem>Customers</MenuItem>
        <MenuItem>Reports</MenuItem>
      </MenuContent>
    </Menu>
  );
}
