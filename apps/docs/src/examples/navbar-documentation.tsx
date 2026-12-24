import {
  Badge,
  Navbar,
  NavbarActions,
  NavbarBrand,
  NavbarContent,
  NavbarLink,
  SearchField,
} from "glowyx-ui";

export default function NavbarDocumentation() {
  return (
    <Navbar path="/guides/first-steps" position="static" variant="line" height="sm" width="full">
      <NavbarBrand>
        Plumbline
        <Badge variant="outline" className="max-sm:hidden">
          4.2
        </Badge>
      </NavbarBrand>
      <NavbarContent label="Documentation" showFrom="md">
        <NavbarLink href="/guides">Guides</NavbarLink>
        <NavbarLink href="/reference">Reference</NavbarLink>
        <NavbarLink href="/changes">Changes</NavbarLink>
      </NavbarContent>
      <NavbarActions>
        <SearchField
          size="sm"
          aria-label="Search the documentation"
          placeholder="Search"
          className="w-32 md:w-48"
        />
      </NavbarActions>
    </Navbar>
  );
}
