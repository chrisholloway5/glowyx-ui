import { SiteFooter, SiteFooterBar, SiteFooterLink } from "glowyx-ui";

export default function SiteFooterSmall() {
  return (
    <SiteFooter variant="line" width="md">
      <SiteFooterBar>
        <p>© 2026 Marta Lind, illustrator</p>
        <SiteFooterLink href="#work">Work</SiteFooterLink>
        <SiteFooterLink href="#prints">Prints</SiteFooterLink>
        <SiteFooterLink href="#contact">Contact</SiteFooterLink>
      </SiteFooterBar>
    </SiteFooter>
  );
}
