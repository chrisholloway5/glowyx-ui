import { cn } from "cn";
import {
  formatMoney,
  Link,
  SiteFooter,
  SiteFooterBar,
  SiteFooterBrand,
  SiteFooterGroup,
  SiteFooterLink,
  SiteFooterMain,
  type SiteFooterProps,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  type LinkGroup,
  brand as ourBrand,
  currency as ourCurrency,
  delivery as ourDelivery,
  groups as ourGroups,
  help as ourHelp,
  labels as ourLabels,
  legal as ourLegal,
  locale as ourLocale,
  payment as ourPayment,
  returns as ourReturns,
  type ShopLink,
  text,
} from "./site-footer-shop-data";
import { HelpHours } from "./site-footer-shop-hours";

export interface SiteFooterShopProps extends Omit<SiteFooterProps, "children"> {
  /** The level of the headings. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  brand?: ReactNode;
  /** Where the logo leads. */
  home?: string;
  delivery?: typeof ourDelivery;
  returns?: typeof ourReturns;
  payment?: typeof ourPayment;
  help?: typeof ourHelp;
  groups?: readonly LinkGroup[];
  rights?: ReactNode;
  legal?: readonly ShopLink[];
  currency?: string;
  /** The language of the prices, the numbers and the hours. */
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

const focusRing =
  "rounded-sm focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-2";

/** A question without an answer is left out. */
const isThere = (...parts: readonly unknown[]) =>
  parts.some((part) => (Array.isArray(part) ? part.length > 0 : Boolean(part)));

/** A number as people write it, as a link: "+44 (0)1632 960 172 ext. 5" calls +441632960172, and then 5. */
function callHref(phone: string): string {
  const [number = "", extension] = phone.split(/\s*(?:ext(?:ension)?\.?|x|#)\s*(?=\d+\s*$)/i);
  const digits = number.replace("(0)", "").replace(/[^+\d]/g, "");
  return `tel:${digits}${extension ? `;ext=${extension.trim()}` : ""}`;
}

/** The end of a shop: what people want to know before they buy, answered, and the links below. */
export function SiteFooterShop({
  headingLevel = 2,
  brand = ourBrand,
  home = "/",
  delivery = ourDelivery,
  returns = ourReturns,
  payment = ourPayment,
  help = ourHelp,
  groups = ourGroups,
  rights = text.rights,
  legal = ourLegal,
  currency = ourCurrency,
  locale = ourLocale,
  labels: ownLabels,
  className,
  ...props
}: SiteFooterShopProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const money = (price: string) =>
    Number(price) === 0 ? labels.free : formatMoney(price, { currency, locale });
  const quiet = "text-muted-foreground";

  const answers = [
    delivery &&
      isThere(delivery.ways, delivery.note, delivery.link) && {
        question: labels.delivery,
        link: delivery.link,
        // The prices need more room than the rest.
        wide: true,
        answer: (
          <>
            <ul className="m-0 list-none p-0">
              {delivery.ways.map(({ label, time, price, freeFrom }) => (
                <li
                  key={label}
                  className="flex flex-wrap justify-between gap-x-4 border-border border-b py-2 first:pt-0"
                >
                  <span className="min-w-0">
                    <span className="block font-medium">{label}</span>{" "}
                    <span className={cn("block", quiet)}>{time}</span>
                  </span>{" "}
                  <span className="ms-auto text-end tabular-nums">
                    <span className="block font-medium" suppressHydrationWarning>
                      {money(price)}
                    </span>{" "}
                    {freeFrom !== undefined && (
                      <span className={cn("block", quiet)} suppressHydrationWarning>
                        {labels.freeFrom(
                          formatMoney(freeFrom, { currency, locale, trimZeros: true }),
                        )}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            {delivery.note && <p className={quiet}>{delivery.note}</p>}
          </>
        ),
      },
    returns && {
      question: labels.returns,
      link: returns.link,
      answer: (
        <>
          <p className="font-semibold text-3xl/9 tracking-tight" suppressHydrationWarning>
            {labels.returnDays(new Intl.NumberFormat(locale).format(returns.days))}
          </p>
          <p className={quiet}>{returns.text}</p>
        </>
      ),
    },
    payment &&
      isThere(payment.ways, payment.note, payment.link) && {
        question: labels.payment,
        link: payment.link,
        answer: (
          <>
            <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
              {payment.ways.map((way) => (
                <li
                  key={way}
                  className="max-w-full rounded-md border border-border bg-background px-2 py-1 font-medium text-xs/4"
                >
                  {way}
                </li>
              ))}
            </ul>
            {payment.note && <p className={quiet}>{payment.note}</p>}
          </>
        ),
      },
    help &&
      isThere(help.phone, help.email, help.hours, help.link) && {
        question: labels.help,
        link: help.link,
        answer: (
          <>
            {(help.phone || help.email) && (
              <ul className="m-0 list-none p-0">
                {help.phone && (
                  <li>
                    <a
                      href={callHref(help.phone)}
                      className={cn(
                        "inline-block max-w-full py-1 font-semibold text-foreground text-lg/6 no-underline hover:underline pointer-coarse:py-2.5",
                        focusRing,
                      )}
                    >
                      <bdi>{help.phone}</bdi>
                    </a>
                  </li>
                )}
                {help.email && (
                  <li>
                    <Link
                      href={`mailto:${help.email}`}
                      tone="default"
                      className="inline-block max-w-full py-1 pointer-coarse:py-2.5"
                    >
                      {help.email}
                    </Link>
                  </li>
                )}
              </ul>
            )}
            {help.hours && (
              <HelpHours hours={help.hours} locale={locale} labels={ownLabels?.hours} />
            )}
          </>
        ),
      },
  ].filter((one) => typeof one === "object" && one !== null);
  const filled = groups.filter(({ links }) => links.length > 0);

  const Heading = `h${headingLevel}` as "h2";
  const logo = brand && (
    <a href={home} className={cn("max-w-full py-1 text-foreground", focusRing)}>
      {brand}
      <span className="sr-only">, {labels.home}</span>
    </a>
  );

  if (answers.length + filled.length + legal.length === 0 && !logo && !rights) return null;
  return (
    <SiteFooter
      variant="line"
      width="xl"
      {...props}
      className={cn("wrap-anywhere [container:foot/inline-size]", className)}
    >
      {answers.length > 0 && (
        // Two and two, or all in one row: never one alone below the others.
        <div className="mb-12 grid grid-cols-1 gap-10 @2xl/foot:grid-cols-2 @5xl/foot:auto-cols-[minmax(0,1fr)] @5xl/foot:grid-flow-col @5xl/foot:grid-cols-none">
          {answers.map(({ question, answer, link, wide }) => (
            <div
              key={question}
              className={cn(
                "flex min-w-0 flex-col items-start gap-4 @2xl/foot:@max-5xl/foot:first:nth-last-[odd]:col-span-2",
                wide ? "@5xl/foot:col-span-3" : "@5xl/foot:col-span-2",
              )}
            >
              <Heading className="m-0 font-semibold text-lg/6 tracking-tight">{question}</Heading>
              <div className="flex w-full flex-col gap-3 *:m-0">{answer}</div>
              {link && (
                <Link
                  href={link.href}
                  className="mt-auto inline-block max-w-full py-1 font-medium pointer-coarse:py-2.5"
                >
                  {link.label}
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
      {filled.length > 0 ? (
        <SiteFooterMain
          label={labels.links}
          headingLevel={headingLevel}
          phone="fold"
          brand={logo && <SiteFooterBrand>{logo}</SiteFooterBrand>}
          className={cn(answers.length > 0 && "border-border border-t pt-10")}
        >
          {filled.map(({ heading, links }) => (
            <SiteFooterGroup key={heading} heading={heading}>
              {links.map(({ label, href }) => (
                <SiteFooterLink key={label} href={href}>
                  {label}
                </SiteFooterLink>
              ))}
            </SiteFooterGroup>
          ))}
        </SiteFooterMain>
      ) : (
        logo && (
          <div className={cn("mb-6", answers.length > 0 && "border-border border-t pt-8")}>
            {logo}
          </div>
        )
      )}
      {(rights || legal.length > 0) && (
        <SiteFooterBar>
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
