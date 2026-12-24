import {
  Button,
  MobileNav,
  MobileNavContent,
  MobileNavFooter,
  MobileNavLink,
  MobileNavList,
  MobileNavTrigger,
} from "glowyx-ui";

export default function MobileNavTop() {
  return (
    <div className="h-96 w-full max-w-sm overflow-hidden rounded-md border border-border">
      {/* The panel unrolls below the nearest positioned element: a relative, sticky or fixed header. */}
      <header className="relative flex items-center justify-between border-border border-b py-1.5 ps-4 pe-2">
        <span className="font-semibold">Corner Bakery</span>
        <MobileNav path="/bread">
          <MobileNavTrigger showLabel />
          <MobileNavContent from="top">
            <MobileNavList>
              <MobileNavLink href="/bread">Bread</MobileNavLink>
              <MobileNavLink href="/cakes">Cakes</MobileNavLink>
              <MobileNavLink href="/visit">Opening hours</MobileNavLink>
            </MobileNavList>
            <MobileNavFooter>
              <Button size="lg">Order for tomorrow</Button>
            </MobileNavFooter>
          </MobileNavContent>
        </MobileNav>
      </header>
      <div className="p-4 text-muted-foreground text-sm">
        <p>The page stays where it is and can still be used while the menu is open.</p>
        <p className="mt-3">Rye, spelt and sourdough, out of the oven at seven every morning.</p>
      </div>
    </div>
  );
}
