import { Navbar, NavbarActions, NavbarBrand, NavbarContent, NavbarLink } from "glowyx-ui";
import { Search } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type navbar from "../content/items/navbar.ts";

const grounds = {
  auto: "bg-linear-to-b from-primary/25 to-transparent",
  light: "bg-[linear-gradient(to_bottom,#141c33,#3c3a63)]",
  dark: "bg-[linear-gradient(to_bottom,#f7e3c4,#f3cfae)]",
};

export default function NavbarVariant({ variant, height, tone }: CombinationOf<typeof navbar>) {
  return (
    <div
      className={`relative h-28 w-64 max-w-full overflow-clip rounded-lg border border-border ${
        variant === "clear" ? grounds[tone] : ""
      }`}
    >
      <Navbar position="static" variant={variant} height={height} tone={tone} path="/shop">
        <NavbarBrand>Nordlys</NavbarBrand>
        <NavbarContent label="Main">
          <NavbarLink href="/shop">Shop</NavbarLink>
        </NavbarContent>
        <NavbarActions>
          <Search aria-hidden="true" className="size-4" />
        </NavbarActions>
      </Navbar>
    </div>
  );
}
