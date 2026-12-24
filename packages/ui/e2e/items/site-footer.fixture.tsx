import {
  SiteFooter,
  SiteFooterBar,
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
    </>,
  );
