import {
  MegaMenuColumn,
  MegaMenuFeature,
  MegaMenuFooter,
  MegaMenuLink,
  MegaMenuPanel,
  MegaMenuTabs,
  Navbar,
  NavbarBrand,
  NavbarContent,
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuList,
  type NavigationMenuProps,
  NavigationMenuTrigger,
} from "glowyx-ui";
import type { ReactNode } from "react";

const slug = (name: string) => name.toLowerCase().replaceAll(" ", "-");

const Column = ({ name, count = 3 }: { name: string; count?: number }) => (
  <MegaMenuColumn heading={name}>
    {Array.from({ length: count }, (_, index) => `${name} ${index + 1}`).map((link) => (
      <MegaMenuLink key={link} href={`#${slug(link)}`} title={link} />
    ))}
  </MegaMenuColumn>
);

const sections = ["Garden", "Kitchen", "Bathroom", "Cellar", "Attic"].map((label) => ({
  value: slug(label),
  label,
  content: [
    <Column key="lamps" name={`${label} lamps`} count={8} />,
    <Column key="paint" name={`${label} paint`} />,
  ],
}));

const Item = ({ name, children }: { name: string; children: ReactNode }) => (
  <NavigationMenuItem value={slug(name)}>
    <NavigationMenuTrigger>{name}</NavigationMenuTrigger>
    {children}
  </NavigationMenuItem>
);

const Site = ({ dir, ...props }: Partial<NavigationMenuProps>) => (
  <div dir={dir}>
    <Navbar width="md">
      <NavbarBrand>Hammer</NavbarBrand>
      <NavbarContent>
        <NavigationMenu label="Main" className="grow" {...props}>
          <NavigationMenuList>
            <Item name="Plain">
              <MegaMenuPanel columns={1}>
                <Column name="Bread" />
              </MegaMenuPanel>
            </Item>
            <Item name="Bar">
              <MegaMenuPanel width="bar" columns={4}>
                {["Bread", "Rolls", "Cakes", "Tarts"].map((name) => (
                  <Column key={name} name={name} />
                ))}
              </MegaMenuPanel>
            </Item>
            <Item name="Screen">
              <MegaMenuPanel width="screen" columns={5}>
                {["Bread", "Rolls", "Cakes", "Tarts"].map((name) => (
                  <Column key={name} name={name} />
                ))}
                <MegaMenuFeature
                  href="#course"
                  title="Bake with us"
                  image={<img src="/oven.png" alt="" loading="lazy" />}
                />
                <MegaMenuFooter>
                  <a href="#all">See all</a>
                </MegaMenuFooter>
              </MegaMenuPanel>
            </Item>
            <Item name="Shop">
              <MegaMenuPanel columns={3}>
                <MegaMenuTabs items={sections} />
              </MegaMenuPanel>
            </Item>
          </NavigationMenuList>
        </NavigationMenu>
      </NavbarContent>
    </Navbar>
    <main style={{ height: 2000, padding: 16 }}>
      <button type="button">In the page</button>
    </main>
  </div>
);

export const Plain = () => <Site />;
export const Open = () => <Site defaultValue="screen" />;
export const RightToLeft = () => <Site dir="rtl" />;
