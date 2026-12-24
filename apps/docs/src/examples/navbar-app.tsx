import {
  Avatar,
  AvatarFallback,
  Button,
  Indicator,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Navbar,
  NavbarActions,
  NavbarBrand,
  NavbarContent,
  SearchField,
} from "glowyx-ui";
import { Bell, Search, Wrench } from "lucide-react";

export default function NavbarApp() {
  return (
    <Navbar position="static" variant="line" height="lg" width="full">
      <NavbarBrand name="Workshop">
        <Wrench aria-hidden="true" className="size-5 text-primary" />
      </NavbarBrand>
      {/* Without a label it is a plain place, here for a search field. A phone gets a button for it. */}
      <NavbarContent className="max-sm:hidden">
        <SearchField
          aria-label="Search jobs and customers"
          placeholder="Search"
          className="w-full max-w-sm"
        />
      </NavbarContent>
      <NavbarActions>
        <Button variant="ghost" size="icon" aria-label="Search" className="sm:hidden">
          <Search />
        </Button>
        <Indicator count={3} label="3 new notifications">
          <Button variant="ghost" size="icon" aria-label="Notifications">
            <Bell />
          </Button>
        </Indicator>
        <Menu>
          <MenuTrigger
            aria-label="LB, your account"
            className="cursor-pointer rounded-full focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <Avatar>
              <AvatarFallback>LB</AvatarFallback>
            </Avatar>
          </MenuTrigger>
          <MenuContent align="end">
            <MenuItem>Your profile</MenuItem>
            <MenuItem>Working hours</MenuItem>
            <MenuItem>Sign out</MenuItem>
          </MenuContent>
        </Menu>
      </NavbarActions>
    </Navbar>
  );
}
