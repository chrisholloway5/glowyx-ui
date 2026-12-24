import { BottomNav, BottomNavItem } from "glowyx-ui";
import { House, Inbox, Search } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type bottomNav from "../content/items/bottom-nav.ts";

export default function BottomNavVariant({ variant, showLabels }: CombinationOf<typeof bottomNav>) {
  return (
    <div className="w-64 max-w-full">
      <BottomNav
        variant={variant}
        showLabels={showLabels}
        defaultValue="home"
        position="static"
        hideFrom={null}
      >
        <BottomNavItem value="home" label="Home" icon={<House />} />
        <BottomNavItem value="search" label="Search" icon={<Search />} />
        <BottomNavItem value="inbox" label="Inbox" icon={<Inbox />} badge={4} />
      </BottomNav>
    </div>
  );
}
