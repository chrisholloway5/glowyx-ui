import {
  SiteFooter,
  SiteFooterBar,
  SiteFooterBrand,
  SiteFooterGroup,
  SiteFooterLink,
  SiteFooterMain,
} from "glowyx-ui";

const groups = [
  { heading: "Shop", links: ["Tents", "Sleeping bags", "Stoves", "Boots", "Gift cards"] },
  { heading: "Help", links: ["Delivery", "Returns", "Repairs", "Sizes"] },
  { heading: "Our shops", links: ["Opening times", "Rent a tent", "Evening talks"] },
];

export default function SiteFooterFolding() {
  return (
    <SiteFooter variant="muted">
      <SiteFooterMain
        phone="fold"
        headingLevel={3}
        brandSpan={1}
        brand={
          <SiteFooterBrand>
            <p className="font-semibold text-foreground text-lg">Out and Back</p>
          </SiteFooterBrand>
        }
      >
        {groups.map(({ heading, links }) => (
          <SiteFooterGroup key={heading} heading={heading}>
            {links.map((name) => (
              <SiteFooterLink key={name} href="#shop">
                {name}
              </SiteFooterLink>
            ))}
          </SiteFooterGroup>
        ))}
      </SiteFooterMain>
      <SiteFooterBar>
        <p>© 2026 Out and Back Ltd</p>
        <SiteFooterLink href="#terms">Terms</SiteFooterLink>
        <SiteFooterLink href="#privacy">Privacy</SiteFooterLink>
      </SiteFooterBar>
    </SiteFooter>
  );
}
