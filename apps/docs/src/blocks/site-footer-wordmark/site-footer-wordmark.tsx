import { cn } from "cn";
import {
  ContainerBleed,
  SiteFooter,
  SiteFooterBar,
  SiteFooterGroup,
  SiteFooterLink,
  SiteFooterMain,
  type SiteFooterProps,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  type FooterList,
  brand as ourBrand,
  labels as ourLabels,
  legal as ourLegal,
  lists as ourLists,
  wordmark as ourWordmark,
  text,
} from "./site-footer-wordmark-data";
import { Wordmark } from "./site-footer-wordmark-name";

export interface SiteFooterWordmarkProps extends Omit<SiteFooterProps, "title" | "children"> {
  /** `inverse` is a dark ground in both modes. */
  tone?: "default" | "inverse";
  /** The level of the headings of the lists. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** The logo with the name in it. */
  brand?: ReactNode;
  /** Where the logo leads. */
  home?: string;
  /** One or two sentences, set large. */
  title?: ReactNode;
  /** One to four. */
  lists?: readonly FooterList[];
  rights?: ReactNode;
  legal?: readonly { label: string; href: string }[];
  /** The name at the very end, as wide as the page, or `null`. */
  wordmark?: { name: string; short?: string } | null;
  /** `outline` draws only the edges of the letters. */
  look?: "filled" | "outline";
  /** The page lifts off the letters, which stand still behind it. `false` lets them scroll with it. */
  reveals?: boolean;
  labels?: Partial<typeof ourLabels>;
}

/** The end of a website: a sentence, a few links, and the name as wide as the page. */
export function SiteFooterWordmark({
  tone = "default",
  headingLevel = 2,
  brand = ourBrand,
  home = "/",
  title = text.title,
  lists = ourLists,
  rights = text.rights,
  legal = ourLegal,
  wordmark = ourWordmark,
  look = "filled",
  reveals = true,
  labels: ownLabels,
  className,
  ...props
}: SiteFooterWordmarkProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const aside = (
    <div className="flex min-w-0 flex-col items-start gap-6 *:max-w-full">
      {brand && (
        <a
          href={home}
          className="rounded-sm text-foreground focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-2"
        >
          {brand}
          <span className="sr-only">, {labels.home}</span>
        </a>
      )}
      {title && (
        <p className="max-w-[26ch] text-balance font-[family-name:var(--font-heading,inherit)] font-medium text-2xl/8 tracking-tight @5xl/foot:text-3xl/9">
          {title}
        </p>
      )}
    </div>
  );
  return (
    <SiteFooter
      {...props}
      className={cn(
        tone === "inverse"
          ? "dark bg-card text-foreground [--glowyx-section-ground:var(--card)] [print-color-adjust:exact]"
          : "[--glowyx-section-ground:var(--background)]",
        wordmark && "pb-0",
        className,
      )}
    >
      <div className="@container/foot">
        {lists.length > 0 ? (
          <SiteFooterMain
            headingLevel={headingLevel}
            label={labels.links}
            className={cn(
              "grid grid-cols-1 gap-x-8 gap-y-12 border-foreground border-t pt-8 @5xl/foot:grid-cols-[minmax(0,calc(41.667%-1.167rem))_minmax(0,1fr)]",
              "[&>nav]:grid-cols-[repeat(auto-fit,minmax(min(100%,max(8.5rem,(100%-6rem)/4)),1fr))] [&>nav]:content-start [&>nav]:gap-x-8",
            )}
            brand={aside}
          >
            {lists.map(({ heading, lines }) => (
              <SiteFooterGroup key={heading} heading={heading}>
                {lines.map(({ text: words, href, external }) =>
                  href ? (
                    <SiteFooterLink
                      key={`${words} ${href}`}
                      href={href}
                      external={external}
                      newTab={external}
                      newTabLabel={labels.newTab}
                    >
                      {words}
                    </SiteFooterLink>
                  ) : (
                    <li key={`${words} ${href}`} className="min-w-0 py-1 text-muted-foreground">
                      {words}
                    </li>
                  ),
                )}
              </SiteFooterGroup>
            ))}
          </SiteFooterMain>
        ) : (
          <div className="border-foreground border-t pt-8">{aside}</div>
        )}
        {(rights || legal.length > 0) && (
          <SiteFooterBar className="mt-16 @5xl/foot:mt-24">
            {rights && <p>{rights}</p>}
            {legal.map(({ label, href }) => (
              <SiteFooterLink key={label} href={href}>
                {label}
              </SiteFooterLink>
            ))}
          </SiteFooterBar>
        )}
      </div>
      {wordmark && (
        <ContainerBleed reach="screen" className="mt-8">
          <Wordmark {...wordmark} look={look} reveals={reveals} />
        </ContainerBleed>
      )}
    </SiteFooter>
  );
}
