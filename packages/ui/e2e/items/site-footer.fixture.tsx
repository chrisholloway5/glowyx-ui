import {
  SiteFooter,
  SiteFooterBar,
  SiteFooterBrand,
  SiteFooterGroup,
  SiteFooterLink,
  SiteFooterMain,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const groups = ["Product", "Company", "Help", "Legal"];
const Scene = ({ phone }: { phone: "open" | "fold" }) => (
  <SiteFooter data-testid={phone}>
    <SiteFooterMain brand="Tidepool" phone={phone} label={phone}>
      {groups.map((heading) => (
        <SiteFooterGroup key={heading} heading={heading}>
          <SiteFooterLink href="#a">{`${heading} one`}</SiteFooterLink>
          <SiteFooterLink href="#b">{`${heading} two`}</SiteFooterLink>
        </SiteFooterGroup>
      ))}
    </SiteFooterMain>
    <SiteFooterBar>Small print</SiteFooterBar>
  </SiteFooter>
);

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <>
      <Scene phone="open" />
      <Scene phone="fold" />
      <SiteFooter data-testid="small">
        <SiteFooterMain
          label="Small"
          brand={<SiteFooterBrand>{"Donaudampfschifffahrt".repeat(4)}</SiteFooterBrand>}
        />
        <SiteFooterBar>
          <p style={{ margin: 0 }}>© 2026 Tidepool</p>
          <SiteFooterLink href="#a" aria-current={false}>
            Cookies
          </SiteFooterLink>
          <SiteFooterLink href="#b" aria-current="page">
            Accessibility
          </SiteFooterLink>
        </SiteFooterBar>
      </SiteFooter>
    </>,
  );
