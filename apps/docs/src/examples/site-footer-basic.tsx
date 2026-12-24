import {
  SiteFooter,
  SiteFooterBar,
  SiteFooterBrand,
  SiteFooterGroup,
  SiteFooterLink,
  SiteFooterMain,
  SiteFooterSocial,
} from "glowyx-ui";
import { Mail, MessageCircle, Rss } from "lucide-react";

const groups = [
  { heading: "Product", links: ["Features", "Prices", "What's new", "Download"] },
  { heading: "Learn", links: ["Guides", "Examples", "Questions", "Status"] },
  { heading: "Company", links: ["About us", "Jobs", "Press"] },
  { heading: "Legal", links: ["Terms", "Privacy", "Imprint"] },
];

export default function SiteFooterBasic() {
  return (
    <SiteFooter variant="line" glow path="/prices">
      <SiteFooterMain
        headingLevel={3}
        brand={
          <SiteFooterBrand>
            <a href="#home" className="rounded-sm font-semibold text-foreground text-lg">
              Tidepool
            </a>
            <p>Plan your week with the people you share a kitchen with.</p>
            <div className="-ms-2 flex">
              <SiteFooterSocial href="#chat" label="Our chat">
                <MessageCircle />
              </SiteFooterSocial>
              <SiteFooterSocial href="#feed" label="News as a feed">
                <Rss />
              </SiteFooterSocial>
              <SiteFooterSocial href="#mail" label="Write to us">
                <Mail />
              </SiteFooterSocial>
            </div>
          </SiteFooterBrand>
        }
      >
        {groups.map(({ heading, links }) => (
          <SiteFooterGroup key={heading} heading={heading}>
            {links.map((name) => (
              <SiteFooterLink
                key={name}
                href={`/${name.toLowerCase()}`}
                badge={name === "Jobs" ? "Hiring" : undefined}
              >
                {name}
              </SiteFooterLink>
            ))}
          </SiteFooterGroup>
        ))}
      </SiteFooterMain>
      <SiteFooterBar>
        <p>© 2026 Tidepool</p>
        <SiteFooterLink href="/cookies">Cookies</SiteFooterLink>
        <SiteFooterLink href="/accessibility">Accessibility</SiteFooterLink>
      </SiteFooterBar>
    </SiteFooter>
  );
}
