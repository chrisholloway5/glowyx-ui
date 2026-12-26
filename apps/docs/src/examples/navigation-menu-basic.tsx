import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPanelLink,
  NavigationMenuTrigger,
} from "glowyx-ui";

export default function NavigationMenuBasic() {
  return (
    <NavigationMenu label="Main">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Your visit</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuPanelLink
              href="/visit/hours"
              title="Opening hours"
              description="Tuesday to Sunday, ten to six."
            />
            <NavigationMenuPanelLink
              href="/visit/tickets"
              title="Tickets"
              description="Free on the first Sunday of the month."
            />
            <NavigationMenuPanelLink
              href="/visit/way"
              title="Finding us"
              description="Five minutes from the harbour."
            />
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="/exhibitions">Exhibitions</NavigationMenuLink>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="/shop">Shop</NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}
