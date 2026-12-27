import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPanelLink,
  NavigationMenuTrigger,
} from "glowyx-ui";

export default function NavigationMenuClickOnly() {
  return (
    <NavigationMenu label="Town hall" openOn="click" panel="own" variant="line">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Services</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuPanelLink href="/services" title="All services" />
            <NavigationMenuPanelLink href="/services/moving" title="Moving house" />
            <NavigationMenuPanelLink href="/services/passport" title="Passports and cards" />
            <NavigationMenuPanelLink href="/services/parking" title="Parking permits" />
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Council</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuPanelLink href="/council/meetings" title="Meetings" />
            <NavigationMenuPanelLink href="/council/members" title="Members" />
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="/contact">Contact</NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}
