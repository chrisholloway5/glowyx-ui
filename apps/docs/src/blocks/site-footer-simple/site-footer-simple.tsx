import { cn } from "cn";
import { SiteFooter, SiteFooterLink, type SiteFooterProps, SiteFooterSocial } from "glowyx-ui";
import type { ReactNode } from "react";
import {
  type FooterLink,
  type FooterPlace,
  brand as ourBrand,
  labels as ourLabels,
  links as ourLinks,
  places as ourPlaces,
  text,
} from "./site-footer-simple-data";

export interface SiteFooterSimpleProps extends Omit<SiteFooterProps, "children"> {
  /** `row` puts all in one line where there is room, `centered` all on one axis. */
  look?: "row" | "centered";
  brand?: ReactNode;
  /** Where the logo leads. */
  home?: string;
  links?: readonly FooterLink[];
  /** Icons that lead to where else you are. */
  places?: readonly FooterPlace[];
  rights?: ReactNode;
  labels?: Partial<typeof ourLabels>;
}

/**
 * One order for the eye, the Tab key and a screen reader: logo, links, icons, rights. In between a phone and
 * a wide page there are two rows, with something at both ends of each.
 */
const row = cn(
  "grid grid-cols-1 items-center gap-y-5",
  "@[40rem]/foot:grid-cols-[minmax(0,auto)_minmax(0,1fr)] @[40rem]/foot:gap-x-10 @[40rem]/foot:gap-y-3",
  "@[60rem]/foot:flex",
);

/** The end of a small site or of an app: whose it is, the few links that have to be there, and where else to look. */
export function SiteFooterSimple({
  look = "row",
  brand = ourBrand,
  home = "/",
  links = ourLinks,
  places = ourPlaces,
  rights = text.rights,
  labels: ownLabels,
  className,
  ...props
}: SiteFooterSimpleProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const isRow = look === "row";
  return (
    <SiteFooter variant="line" {...props} className={cn("[container:foot/inline-size]", className)}>
      <div className={isRow ? row : "flex flex-col items-center gap-5 text-center"}>
        {brand && (
          <a
            href={home}
            className={cn(
              "w-fit max-w-full rounded-sm text-foreground focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-2",
              isRow && links.length === 0 && "@[60rem]/foot:me-auto",
            )}
          >
            {brand}
            <span className="sr-only">, {labels.home}</span>
          </a>
        )}
        {links.length > 0 && (
          <nav
            aria-label={labels.links}
            className={cn(
              "min-w-0 max-w-full",
              isRow && "@[40rem]/foot:justify-self-end @[60rem]/foot:me-auto",
              isRow && !brand && "@[40rem]/foot:col-span-full @[40rem]/foot:justify-self-start",
            )}
          >
            <ul
              className={cn(
                "m-0 list-none p-0",
                isRow
                  ? // Two columns on a phone, whose rows a thumb can tell apart.
                    "grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-x-6 @max-[40rem]/foot:*:flex @max-[40rem]/foot:*:min-h-11 @max-[40rem]/foot:*:items-center @[40rem]/foot:flex @[40rem]/foot:flex-wrap"
                  : "flex flex-wrap justify-center gap-x-6 gap-y-1",
              )}
            >
              {links.map(({ label, href }) => (
                <li key={label} className="min-w-0">
                  <SiteFooterLink href={href}>{label}</SiteFooterLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {places.length > 0 && (
          <div
            className={cn(
              "flex flex-wrap",
              // The first icon's edge, or the last one's, is in line with the words.
              isRow
                ? "-ms-2 @[40rem]/foot:-me-2 @[40rem]/foot:ms-0 @[40rem]/foot:col-start-2 @[40rem]/foot:row-start-2 @[40rem]/foot:justify-self-end @[60rem]/foot:me-0"
                : "justify-center",
            )}
          >
            {places.map(({ label, href, icon }) => (
              <SiteFooterSocial key={label} href={href} label={label}>
                {icon}
              </SiteFooterSocial>
            ))}
          </div>
        )}
        {rights && (
          <p
            className={cn(
              "min-w-0 text-muted-foreground",
              isRow && "@[40rem]/foot:col-start-1 @[40rem]/foot:row-start-2",
            )}
          >
            {rights}
          </p>
        )}
      </div>
    </SiteFooter>
  );
}
