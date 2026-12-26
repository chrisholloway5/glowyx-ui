import {
  MegaMenuColumn,
  MegaMenuFeature,
  MegaMenuFooter,
  MegaMenuLink,
  MegaMenuPanel,
  type MegaMenuPanelProps,
  Navbar,
  NavbarBrand,
  NavbarContent,
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  SamplePicture,
} from "glowyx-ui";

const Regions = ({ width }: Pick<MegaMenuPanelProps, "width">) => (
  <MegaMenuPanel width={width} columns={5}>
    <MegaMenuColumn heading="By the sea" span={2}>
      <MegaMenuLink href="/houses/north-sea" title="North Sea" description="Behind the dike." />
      <MegaMenuLink href="/houses/baltic" title="Baltic" description="Pines down to the sand." />
      <MegaMenuLink href="/houses/atlantic" title="Atlantic" description="For wind and waves." />
      <MegaMenuLink href="/houses/islands" title="Islands" description="With the ferry." />
    </MegaMenuColumn>
    <MegaMenuColumn heading="In the hills">
      <MegaMenuLink href="/houses/forest" title="Forest" description="No neighbours." />
      <MegaMenuLink href="/houses/vineyards" title="Vineyards" description="Best in October." />
    </MegaMenuColumn>
    <MegaMenuFeature
      span={2}
      href="/houses/last-minute"
      image={<SamplePicture scene="hills" label="" />}
      title="Free next weekend"
      description="Eleven houses, from two nights."
    />
    <MegaMenuFooter>
      <a href="/houses" className="font-medium underline underline-offset-4">
        See all 214 houses
      </a>
    </MegaMenuFooter>
  </MegaMenuPanel>
);

export default function MegaMenuFullWidth() {
  return (
    <Navbar position="static" variant="line" className="w-full">
      <NavbarBrand>Seven Nights</NavbarBrand>
      <NavbarContent>
        <NavigationMenu label="Main" className="grow">
          <NavigationMenuList>
            <NavigationMenuItem>
              <NavigationMenuTrigger>Houses</NavigationMenuTrigger>
              <Regions width="screen" />
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuTrigger>As wide as the bar</NavigationMenuTrigger>
              <Regions width="bar" />
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuLink href="/let">Let your house</NavigationMenuLink>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      </NavbarContent>
    </Navbar>
  );
}
