import {
  SiteFooter,
  SiteFooterBar,
  SiteFooterBrand,
  SiteFooterGroup,
  SiteFooterLink,
  SiteFooterMain,
  type SiteFooterProps,
  SiteFooterSocial,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  type FooterGroup,
  type FooterLink,
  type FooterPlace,
  brand as ourBrand,
  groups as ourGroups,
  labels as ourLabels,
  legal as ourLegal,
  places as ourPlaces,
  text,
} from "./site-footer-columns-data";

export interface SiteFooterColumnsProps extends Omit<SiteFooterProps, "children"> {
  /** The level of the groups' headings. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  brand?: ReactNode;
  /** Where the logo leads. */
  home?: string;
  /** One sentence on what you do. */
  description?: ReactNode;
  /** Two to six. */
  groups?: readonly FooterGroup[];
  /** Icons that lead to where else you are. */
  places?: readonly FooterPlace[];
  rights?: ReactNode;
  legal?: readonly FooterLink[];
  labels?: Partial<typeof ourLabels>;
}

/**
 * As many columns as leave no group alone in a row: four stand in four or in two, five in five, three or two,
 * six in six, three or two.
 * It goes by the room of the groups themselves, so it holds with the brand beside them and above them.
 */
const columns: Readonly<Record<number, string>> = {
  4: "[&>nav]:grid-cols-[repeat(auto-fit,minmax(min(100%,max(8rem,(100%-4.6rem)/4,min((100%-1.6rem)/2,(40.5rem-100%)*999))),1fr))]",
  5: "[&>nav]:grid-cols-[repeat(auto-fit,minmax(min(100%,max(8rem,(100%-6.1rem)/5,min((100%-3.1rem)/3,(51rem-100%)*999),min((100%-1.6rem)/2,(30rem-100%)*999))),1fr))]",
  6: "[&>nav]:grid-cols-[repeat(auto-fit,minmax(min(100%,max(8rem,(100%-7.6rem)/6,min((100%-3.1rem)/3,(56rem-100%)*999),min((100%-1.6rem)/2,(30rem-100%)*999))),1fr))]",
};

/** The end of a website: all its pages in a few named columns, open at every width. */
export function SiteFooterColumns({
  headingLevel = 2,
  brand = ourBrand,
  home = "/",
  description = text.description,
  groups = ourGroups,
  places = ourPlaces,
  rights = text.rights,
  legal = ourLegal,
  labels: ownLabels,
  ...props
}: SiteFooterColumnsProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const link = ({ label, href, badge, external }: FooterLink) => (
    <SiteFooterLink
      key={label}
      href={href}
      badge={badge}
      external={external}
      newTab={external}
      newTabLabel={labels.newTab}
    >
      {label}
    </SiteFooterLink>
  );
  return (
    <SiteFooter variant="line" {...props}>
      <SiteFooterMain
        headingLevel={headingLevel}
        label={labels.links}
        className={columns[groups.length]}
        // Five need the room that a wider brand would take.
        brandSpan={groups.length > 4 ? 1 : 2}
        brand={
          <SiteFooterBrand>
            <a
              href={home}
              className="rounded-sm text-foreground focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-2"
            >
              {brand}
            </a>
            {description && <p className="max-w-[28ch] text-pretty text-sm">{description}</p>}
            {places.length > 0 && (
              // The first icon's edge is in line with the words above it.
              <div className="-ms-2 flex flex-wrap">
                {places.map(({ label, href, icon }) => (
                  <SiteFooterSocial key={href} href={href} label={label}>
                    {icon}
                  </SiteFooterSocial>
                ))}
              </div>
            )}
          </SiteFooterBrand>
        }
      >
        {groups.map(({ heading, links }) => (
          <SiteFooterGroup key={heading} heading={heading}>
            {links.map(link)}
          </SiteFooterGroup>
        ))}
      </SiteFooterMain>
      <SiteFooterBar>
        <p>{rights}</p>
        {legal.map(link)}
      </SiteFooterBar>
    </SiteFooter>
  );
}
