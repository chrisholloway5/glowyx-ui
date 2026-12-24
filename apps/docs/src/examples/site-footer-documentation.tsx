import {
  Link,
  SiteFooter,
  SiteFooterBar,
  SiteFooterGroup,
  SiteFooterLink,
  SiteFooterMain,
} from "glowyx-ui";

export default function SiteFooterDocumentation() {
  return (
    <SiteFooter variant="line" width="md">
      <SiteFooterMain headingLevel={3}>
        <SiteFooterGroup heading="Read">
          <SiteFooterLink href="#start">Getting started</SiteFooterLink>
          <SiteFooterLink href="#reference">Reference</SiteFooterLink>
        </SiteFooterGroup>
        <SiteFooterGroup heading="Take part">
          <SiteFooterLink href="https://code.example.org/issues" external>
            Report a mistake
          </SiteFooterLink>
          <SiteFooterLink href="https://chat.example.org" external>
            Ask in the chat
          </SiteFooterLink>
        </SiteFooterGroup>
        <SiteFooterGroup heading="Versions">
          <SiteFooterLink href="#v4">Version 4</SiteFooterLink>
          <SiteFooterLink href="#v3">Version 3</SiteFooterLink>
        </SiteFooterGroup>
      </SiteFooterMain>
      <SiteFooterBar>
        <p>
          Something wrong here?{" "}
          <Link href="#edit" tone="default">
            Edit this page
          </Link>
          . The text is free to use under CC BY 4.0.
        </p>
      </SiteFooterBar>
    </SiteFooter>
  );
}
