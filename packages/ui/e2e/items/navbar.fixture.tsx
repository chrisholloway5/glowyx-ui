import {
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Navbar,
  NavbarActions,
  NavbarBrand,
  NavbarContent,
  NavbarLink,
  type NavbarProps,
} from "glowyx-ui";
import { type ReactNode, useState } from "react";
import { createRoot } from "react-dom/client";

const links = ["Shop", "Events", "About us"];

function Site({
  brand = "Harbour Books",
  action = "Go",
  from = "md",
  extra,
  ...props
}: NavbarProps & {
  brand?: string;
  action?: string;
  from?: "md" | undefined;
  extra?: ReactNode;
}) {
  return (
    <Navbar {...props}>
      <NavbarBrand>{brand}</NavbarBrand>
      <NavbarContent label="Main" align="center" showFrom={from}>
        {links.map((name) => (
          <NavbarLink key={name} href={`#${name}`}>
            {name}
          </NavbarLink>
        ))}
      </NavbarContent>
      <NavbarActions>
        {extra}
        <Button>{action}</Button>
      </NavbarActions>
    </Navbar>
  );
}

const scenes = {
  uneven: () => (
    <Site action="Bernadette Castellanos-Whitmore" brand="Nord" position="static" width="full" />
  ),
  tight: () => (
    <Site
      action="Bernadette Castellanos-Whitmore, Westerland"
      brand="Harbour Books and Maps"
      position="static"
      width="full"
    />
  ),
  long: () => (
    <Site brand="The Harbour Bookshop and Reading Room of Westerland" position="static" />
  ),
  leaves: () => (
    <Site
      hideOnScroll
      extra={
        <Menu modal={false}>
          <MenuTrigger>Language</MenuTrigger>
          <MenuContent>
            <MenuItem>Deutsch</MenuItem>
          </MenuContent>
        </Menu>
      }
    />
  ),
  floating: () => <Site variant="floating" hideOnScroll />,
  current: () => (
    <Navbar path="/events">
      <NavbarContent label="Main">
        <NavbarLink href="/events">Events</NavbarLink>
      </NavbarContent>
    </Navbar>
  ),
  /** The app says by itself which one is current. */
  told: () => (
    <Navbar>
      <NavbarContent label="Main">
        <NavbarLink href="/shop" aria-current={false}>
          Shop
        </NavbarLink>
        <NavbarLink href="/events" aria-current="page">
          Events
        </NavbarLink>
        <NavbarLink href="/about">About us</NavbarLink>
      </NavbarContent>
    </Navbar>
  ),
  clear: () => <Site variant="clear" tone="light" />,
};

function Scene() {
  const [name, setName] = useState<keyof typeof scenes>("uneven");
  const Bar = scenes[name];
  return (
    <div>
      <Bar />
      <main>
        {(Object.keys(scenes) as (keyof typeof scenes)[]).map((each) => (
          <button key={each} type="button" onClick={() => setName(each)}>
            {`Scene ${each}`}
          </button>
        ))}
        <div style={{ height: 1200 }} />
        <a href="#middle">In the middle</a>
        <div style={{ height: 1200 }} />
        <a href="#end">At the end</a>
        <div style={{ height: 1200 }} />
      </main>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Scene />);
