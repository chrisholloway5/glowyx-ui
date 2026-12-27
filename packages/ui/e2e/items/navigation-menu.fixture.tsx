import {
  Navbar,
  NavbarActions,
  NavbarBrand,
  NavbarContent,
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPanelLink,
  type NavigationMenuProps,
  NavigationMenuTrigger,
} from "glowyx-ui";
import type { ReactNode } from "react";

const slug = (name: string) => name.toLowerCase().replaceAll(" ", "-");

function Group({ name, links, children }: { name: string; links: string[]; children?: ReactNode }) {
  return (
    <NavigationMenuItem value={slug(name)}>
      <NavigationMenuTrigger>{name}</NavigationMenuTrigger>
      <NavigationMenuContent>
        {links.map((link) => (
          <NavigationMenuPanelLink
            key={link}
            href={`#${slug(link)}`}
            title={link}
            description="One line about it."
          />
        ))}
        {children}
      </NavigationMenuContent>
    </NavigationMenuItem>
  );
}

const Site = (props: Partial<NavigationMenuProps>) => (
  <NavigationMenu data-glowyx-navigation-menu="" label="Main" {...props}>
    <NavigationMenuList>
      <Group name="Guides" links={["Bread", "Rolls", "Cakes"]} />
      <Group name="Tools" links={["Bowls", "Ovens"]}>
        <p style={{ margin: 0, padding: 16 }}>
          <a href="#tools">All tools</a>
        </p>
      </Group>
      <Group name="Flour" links={["Wheat", "Rye"]} />
      <NavigationMenuItem>
        <NavigationMenuLink href="#prices">Prices</NavigationMenuLink>
      </NavigationMenuItem>
    </NavigationMenuList>
  </NavigationMenu>
);

const Page = ({ children }: { children?: ReactNode }) => (
  <main style={{ padding: 16 }}>
    {children}
    <div style={{ height: 900 }} />
    <h2 id="cakes">All about cakes</h2>
    <a href="/after">After the cakes</a>
    <div style={{ height: 1200 }} />
  </main>
);

export const Plain = () => (
  <>
    <header style={{ padding: 16 }}>
      <Site />
    </header>
    <Page>
      <button
        type="button"
        onClick={() => {
          document.body.dataset.pressed = "";
        }}
      >
        In the page
      </button>
    </Page>
  </>
);

export const Own = () => (
  <header style={{ padding: 16 }}>
    <Site panel="own" />
  </header>
);

/** At the end of the row, so that a panel has no room under its trigger. */
export const AtTheEnd = () => (
  <header style={{ display: "flex", justifyContent: "flex-end", padding: 4 }}>
    <Site />
  </header>
);

export const Sticky = () => (
  <>
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 40,
        padding: 16,
        background: "var(--background)",
      }}
    >
      <Site />
    </header>
    <Page />
  </>
);

export const Tall = () => (
  <>
    <header style={{ padding: 16 }}>
      <NavigationMenu data-glowyx-navigation-menu="" label="Main">
        <NavigationMenuList>
          <Group
            name="Places"
            links={Array.from({ length: 40 }, (_, index) => `Place ${index + 1}`)}
          />
          <NavigationMenuItem>
            <NavigationMenuLink href="#prices">Prices</NavigationMenuLink>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
    </header>
    <Page />
  </>
);

const many = ["Garden", "Kitchen", "Bathroom", "Lamps", "Paint", "Offers"];

export const Many = () => (
  <>
    <Navbar position="static" width="full">
      <NavbarBrand>Hammer and Co</NavbarBrand>
      <NavbarContent align="center">
        <NavigationMenu data-glowyx-navigation-menu="" label="Main">
          <NavigationMenuList>
            {many.map((name) =>
              name.length > 5 ? (
                <Group key={name} name={name} links={[`${name} one`, `${name} two`]} />
              ) : (
                <NavigationMenuItem key={name}>
                  <NavigationMenuLink href={`#${name}`}>{name}</NavigationMenuLink>
                </NavigationMenuItem>
              ),
            )}
          </NavigationMenuList>
        </NavigationMenu>
      </NavbarContent>
      <NavbarActions>
        <a href="/basket">Basket</a>
      </NavbarActions>
    </Navbar>
    <Page />
  </>
);

/** What an app may bring: long names, a name without a space, an Arabic one. */
export const Long = () => (
  <NavigationMenu data-glowyx-navigation-menu="" label="Main">
    <NavigationMenuList>
      <Group name="Names" links={["W".repeat(40), "إشعارات وأخبار", "Rolls"]} />
      <Group name={"M".repeat(40)} links={["Wheat"]} />
    </NavigationMenuList>
  </NavigationMenu>
);
