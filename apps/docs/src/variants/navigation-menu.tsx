import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPanelLink,
  NavigationMenuTrigger,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type navigationMenu from "../content/items/navigation-menu.ts";

const paths = { link: "/prices", panel: "/courses/evening" };

export default function NavigationMenuVariant({
  variant,
  size,
  current,
}: CombinationOf<typeof navigationMenu>) {
  return (
    <NavigationMenu
      label={`${variant}, ${size}, ${current}`}
      variant={variant}
      size={size}
      path={paths[current]}
    >
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Courses</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuPanelLink href="/courses/evening" title="In the evening" />
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="/prices">Prices</NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}
