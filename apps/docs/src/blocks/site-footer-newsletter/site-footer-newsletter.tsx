import { cn } from "cn";
import {
  Link,
  SiteFooter,
  SiteFooterBar,
  SiteFooterGroup,
  SiteFooterLink,
  SiteFooterMain,
  type SiteFooterProps,
  textClasses,
} from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  type FooterGroup,
  type FooterLink,
  brand as ourBrand,
  groups as ourGroups,
  labels as ourLabels,
  last as ourLast,
  legal as ourLegal,
  privacyHref as ourPrivacyHref,
  text,
} from "./site-footer-newsletter-data";
import { SiteFooterNewsletterForm } from "./site-footer-newsletter-form";

export interface SiteFooterNewsletterProps extends Omit<SiteFooterProps, "title" | "children"> {
  /** The level of its headings. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  title?: ReactNode;
  description?: ReactNode;
  /** One sentence on what happens to the address. */
  note?: ReactNode;
  privacyHref?: string | null;
  /** The way to a letter that is out already, or `null`. */
  last?: FooterLink | null;
  /** Where the browser sends the address without a script. */
  action?: string;
  brand?: ReactNode;
  /** Where the logo leads. */
  home?: string;
  /** Two to four. */
  groups?: readonly FooterGroup[];
  rights?: ReactNode;
  legal?: readonly FooterLink[];
  labels?: Partial<typeof ourLabels>;
}

/** Four groups stand in four columns or in two, and never three and one. */
const four =
  "[&>nav]:grid-cols-[repeat(auto-fit,minmax(min(100%,max(8rem,(100%-4.6rem)/4,min((100%-1.6rem)/2,(40.5rem-100%)*999))),1fr))]";

/** Where only two of three have room beside each other, the third takes the whole line, with its links in two columns. */
const third =
  "@min-[19.5rem]/foot:@max-[32rem]/foot:col-span-full @min-[19.5rem]/foot:@max-[32rem]/foot:[&_ul]:grid-cols-2 @min-[19.5rem]/foot:@max-[32rem]/foot:[&_ul]:grid @min-[19.5rem]/foot:@max-[32rem]/foot:[&_ul]:gap-x-6";

/** The end of a website that writes to its readers: a field for the letter, and beside it the links. */
export function SiteFooterNewsletter({
  headingLevel = 2,
  title = text.title,
  description = text.description,
  note = text.note,
  privacyHref = ourPrivacyHref,
  last = ourLast,
  action,
  brand = ourBrand,
  home = "/",
  groups = ourGroups,
  rights = text.rights,
  legal = ourLegal,
  labels: ownLabels,
  className,
  ...props
}: SiteFooterNewsletterProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const Title = `h${headingLevel}` as "h2";
  return (
    <SiteFooter variant="line" {...props} className={cn("[container:foot/inline-size]", className)}>
      <div className="grid grid-cols-1 gap-y-10 @[64rem]/foot:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] @[64rem]/foot:gap-x-20">
        {/* A card on a phone, a band on a tablet, and a column without a ground on a wide page. */}
        <div
          className={cn(
            "grid min-w-0 grid-cols-1 content-start gap-x-10 gap-y-6 rounded-2xl bg-muted/60 p-5",
            "@[44rem]/foot:grid-cols-2 @[44rem]/foot:p-8",
            "@[64rem]/foot:grid-cols-1 @[64rem]/foot:rounded-none @[64rem]/foot:bg-transparent @[64rem]/foot:p-0",
          )}
        >
          <div className="min-w-0">
            <Title className={cn(textClasses({ size: "title-lg" }), "text-balance")}>{title}</Title>
            {description && (
              <p className="mt-2.5 max-w-[46ch] text-pretty text-base text-muted-foreground">
                {description}
              </p>
            )}
            {last && (
              <Link
                href={last.href}
                standalone
                variant="quiet"
                tone="default"
                icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
                className="mt-3 font-medium"
              >
                {last.label}
              </Link>
            )}
          </div>
          <div className="min-w-0 max-w-md">
            <SiteFooterNewsletterForm
              note={note}
              privacyHref={privacyHref ?? undefined}
              action={action}
              labels={ownLabels}
            />
          </div>
        </div>
        {groups.length > 0 && (
          <SiteFooterMain
            headingLevel={headingLevel}
            label={labels.links}
            className={cn(groups.length === 4 && four)}
          >
            {groups.map(({ heading, links }, at) => (
              <SiteFooterGroup
                key={heading}
                heading={heading}
                className={cn(groups.length === 3 && at === 2 && third)}
              >
                {links.map(({ label, href }) => (
                  <SiteFooterLink key={label} href={href}>
                    {label}
                  </SiteFooterLink>
                ))}
              </SiteFooterGroup>
            ))}
          </SiteFooterMain>
        )}
      </div>
      {(brand || rights || legal.length > 0) && (
        <SiteFooterBar className="mt-10 border-border border-t pt-6">
          {brand && (
            <a
              href={home}
              className="w-fit max-w-full rounded-sm text-foreground focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-2"
            >
              {brand}
              <span className="sr-only">, {labels.home}</span>
            </a>
          )}
          {rights && <p>{rights}</p>}
          {legal.map(({ label, href }) => (
            <SiteFooterLink key={label} href={href}>
              {label}
            </SiteFooterLink>
          ))}
        </SiteFooterBar>
      )}
    </SiteFooter>
  );
}
