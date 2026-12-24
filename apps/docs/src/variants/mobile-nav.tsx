import {
  MobileNav,
  MobileNavContent,
  MobileNavGroup,
  MobileNavLink,
  MobileNavList,
  MobileNavTrigger,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type mobileNav from "../content/items/mobile-nav.ts";

const places = { side: "Side", top: "Top", full: "Full" };
const ways = { accordion: "unfolds", drill: "slides" };

export default function MobileNavVariant({
  from,
  levels,
  showLabel,
}: CombinationOf<typeof mobileNav>) {
  return (
    <div className="relative flex w-44 max-w-full justify-end rounded-md border border-border p-1">
      <MobileNav levels={levels} path="/lamps/table">
        {/* Closed they look alike, so each button says what it opens. */}
        <MobileNavTrigger
          label={`${places[from]}, ${ways[levels]}`}
          showLabel={showLabel === "true"}
        />
        <MobileNavContent from={from}>
          <MobileNavList>
            <MobileNavGroup label="Lamps" href="/lamps">
              <MobileNavLink href="/lamps/table">Table lamps</MobileNavLink>
            </MobileNavGroup>
            <MobileNavLink href="/sale">Sale</MobileNavLink>
          </MobileNavList>
        </MobileNavContent>
      </MobileNav>
    </div>
  );
}
