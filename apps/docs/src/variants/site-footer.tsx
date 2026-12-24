import {
  SiteFooter,
  SiteFooterBar,
  SiteFooterGroup,
  SiteFooterLink,
  SiteFooterMain,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type siteFooter from "../content/items/site-footer.ts";

export default function SiteFooterVariant({
  variant,
  phone,
  glow,
}: CombinationOf<typeof siteFooter>) {
  return (
    <div className="w-88 max-w-full">
      {/* In a page it is a landmark. Here there are many of them. */}
      <SiteFooter variant={variant} glow={glow === "on"} render={<div />}>
        <SiteFooterMain
          phone={phone}
          headingLevel={3}
          label={`Footer, ${variant}, ${phone}, ${glow}`}
        >
          <SiteFooterGroup heading="Product">
            <SiteFooterLink href="#prices">Prices</SiteFooterLink>
            <SiteFooterLink href="#new">What's new</SiteFooterLink>
          </SiteFooterGroup>
          <SiteFooterGroup heading="Company">
            <SiteFooterLink href="#about">About us</SiteFooterLink>
            <SiteFooterLink href="#jobs">Jobs</SiteFooterLink>
          </SiteFooterGroup>
        </SiteFooterMain>
        <SiteFooterBar>
          <p>© 2026 Tidepool</p>
        </SiteFooterBar>
      </SiteFooter>
    </div>
  );
}
