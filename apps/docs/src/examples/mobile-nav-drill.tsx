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

export default function MobileNavDrill() {
  return (
    <div className="flex w-full max-w-sm items-center justify-between rounded-md border border-border py-1.5 ps-4 pe-2">
      <span className="font-semibold">Hearth &amp; Home</span>
      <MobileNav levels="drill">
        <MobileNavTrigger label="Shop" showLabel />
        <MobileNavContent title="Shop">
          <MobileNavList label="Shop" overviewLabel="Show all">
            <MobileNavLink href="/new">New this week</MobileNavLink>
            <MobileNavGroup label="Lighting" href="/lighting">
              <MobileNavGroup label="Lamps" href="/lighting/lamps">
                <MobileNavLink href="/lighting/lamps/table">Table lamps</MobileNavLink>
                <MobileNavLink href="/lighting/lamps/floor">Floor lamps</MobileNavLink>
                <MobileNavLink href="/lighting/lamps/wall">Wall lamps</MobileNavLink>
              </MobileNavGroup>
              <MobileNavLink href="/lighting/bulbs">Bulbs</MobileNavLink>
              <MobileNavLink href="/lighting/candles">Candles</MobileNavLink>
            </MobileNavGroup>
            <MobileNavGroup label="Kitchen" href="/kitchen">
              <MobileNavLink href="/kitchen/pans">Pots and pans</MobileNavLink>
              <MobileNavLink href="/kitchen/knives">Knives and boards</MobileNavLink>
            </MobileNavGroup>
            <MobileNavLink href="/garden">Garden</MobileNavLink>
            <MobileNavLink href="/sale">Sale</MobileNavLink>
          </MobileNavList>
          <MobileNavFooter>
            <Button variant="outline" size="lg">
              Find a shop
            </Button>
          </MobileNavFooter>
        </MobileNavContent>
      </MobileNav>
    </div>
  );
}
