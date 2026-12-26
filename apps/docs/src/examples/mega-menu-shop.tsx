import {
  MegaMenuColumn,
  MegaMenuFooter,
  MegaMenuLink,
  MegaMenuPanel,
  MegaMenuTabs,
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "glowyx-ui";

const rooms = {
  Kitchen: {
    Cook: ["Pots", "Pans", "Knives", "Baking tins"],
    Eat: ["Plates", "Glasses", "Cutlery", "Table linen"],
  },
  "Living room": {
    Sit: ["Sofas", "Armchairs", "Cushions"],
    Light: ["Floor lamps", "Table lamps", "Candles"],
  },
  Bedroom: {
    Sleep: ["Beds", "Mattresses", "Pillows", "Bed linen"],
    Store: ["Wardrobes", "Chests of drawers"],
  },
  Bathroom: {
    Wash: ["Towels", "Bath mats", "Mirrors"],
    Store: ["Shelves", "Baskets"],
  },
  Garden: {
    Sit: ["Benches", "Folding chairs", "Hammocks"],
    Grow: ["Pots for plants", "Tools", "Seeds"],
  },
};

const at = (...names: string[]) =>
  `/shop/${names.map((name) => name.toLowerCase().replaceAll(" ", "-")).join("/")}`;

export default function MegaMenuShop() {
  return (
    <NavigationMenu label="Shop">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Rooms</NavigationMenuTrigger>
          <MegaMenuPanel columns={3}>
            <MegaMenuTabs
              items={Object.entries(rooms).map(([room, groups]) => ({
                value: room,
                label: room,
                content: Object.entries(groups).map(([heading, things]) => (
                  <MegaMenuColumn key={heading} heading={heading}>
                    {things.map((thing) => (
                      <MegaMenuLink key={thing} href={at(room, thing)} title={thing} />
                    ))}
                  </MegaMenuColumn>
                )),
              }))}
            />
            <MegaMenuFooter>
              <MegaMenuLink href="/shop/sale" title="Sale" badge="to 6 January" />
              <MegaMenuLink href="/shop/second-hand" title="Second hand" />
            </MegaMenuFooter>
          </MegaMenuPanel>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="/shops">Our shops</NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}
