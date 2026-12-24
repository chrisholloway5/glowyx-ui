import {
  Button,
  MobileNav,
  MobileNavContent,
  MobileNavFooter,
  MobileNavGroup,
  MobileNavLink,
  MobileNavList,
  MobileNavTrigger,
} from "glowyx-ui";

export default function MobileNavBasic() {
  return (
    <div className="flex w-full max-w-sm items-center justify-between rounded-md border border-border py-1.5 ps-4 pe-2">
      <span className="font-semibold">Nordlys</span>
      {/* On your page add hideFrom="md", and show the wide navigation from there on. */}
      <MobileNav path="/journeys/fjords">
        <MobileNavTrigger />
        <MobileNavContent>
          <MobileNavList>
            <MobileNavGroup label="Journeys" href="/journeys">
              <MobileNavLink href="/journeys/fjords">Fjords by ferry</MobileNavLink>
              <MobileNavLink href="/journeys/lights">Northern lights</MobileNavLink>
              <MobileNavLink href="/journeys/islands">Island hopping</MobileNavLink>
            </MobileNavGroup>
            <MobileNavGroup label="Where to stay">
              <MobileNavLink href="/stay/cabins">Cabins</MobileNavLink>
              <MobileNavLink href="/stay/lighthouses">Lighthouses</MobileNavLink>
            </MobileNavGroup>
            <MobileNavLink href="/prices">Prices</MobileNavLink>
            <MobileNavLink href="/stories">Stories</MobileNavLink>
            <MobileNavLink href="/about">About us</MobileNavLink>
          </MobileNavList>
          <MobileNavFooter>
            <Button variant="outline" size="lg">
              Sign in
            </Button>
            <Button size="lg">Book a journey</Button>
          </MobileNavFooter>
        </MobileNavContent>
      </MobileNav>
    </div>
  );
}
