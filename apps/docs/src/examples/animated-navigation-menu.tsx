import {
  AnimatedCalendarIcon,
  AnimatedGlobeIcon,
  AnimatedLogOutIcon,
  AnimatedMapPinIcon,
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "glowyx-ui";

export default function AnimatedNavigationMenu() {
  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline" />}>Nora Lindqvist</MenuTrigger>
      <MenuContent>
        <MenuItem>
          <AnimatedCalendarIcon /> Your calendar
        </MenuItem>
        <MenuItem>
          <AnimatedMapPinIcon /> Your addresses
        </MenuItem>
        <MenuItem>
          <AnimatedGlobeIcon /> Language and region
        </MenuItem>
        <MenuSeparator />
        <MenuItem>
          <AnimatedLogOutIcon /> Log out
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
