import { Button, Input, SkipLink } from "glowyx-ui";

const links = [
  { href: "#boots", label: "Skip to the boots" },
  { href: "#shop-search", label: "Skip to the search" },
  { href: "#shop-help", label: "Skip to help and contact" },
];

export default function SkipLinkSeveral() {
  return (
    // contain-layout keeps the links in this small page. On a real one they need nothing around them.
    <div className="contain-layout w-full max-w-xl overflow-hidden rounded-lg border border-border text-sm">
      <p className="bg-muted px-5 py-2 text-muted-foreground text-xs">
        Click here, then press Tab.
      </p>
      <SkipLink links={links} />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-border border-y px-5 py-3">
        <nav aria-label="Shop" className="flex gap-5">
          <a href="#tents">Tents</a>
          <a href="#packs">Packs</a>
        </nav>
        <Input
          id="shop-search"
          type="search"
          aria-label="Search the shop"
          placeholder="Search"
          className="min-w-0 max-w-48 flex-1"
        />
      </div>
      <div id="boots" className="grid justify-items-start gap-3 p-5">
        <h3 className="font-semibold text-lg">Walking boots</h3>
        <p>12 pairs, from light trail shoes to boots for snow.</p>
        <Button variant="outline" size="sm">
          Show the sizes in stock
        </Button>
      </div>
      <div id="shop-help" className="flex flex-wrap gap-5 border-border border-t px-5 py-3">
        <a href="#returns">Returns</a>
        <a href="#contact">Write to us</a>
      </div>
    </div>
  );
}
