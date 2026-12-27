import { cn } from "cn";
import {
  buttonVariants,
  ContactDetails,
  type InstantLike,
  Link,
  type PlaceFacts,
  SiteFooter,
  SiteFooterBar,
  SiteFooterLink,
  type SiteFooterProps,
} from "glowyx-ui";
import { NavigationIcon, PhoneIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  type FooterLink,
  at as ourAt,
  brand as ourBrand,
  labels as ourLabels,
  legal as ourLegal,
  locale as ourLocale,
  others as ourOthers,
  place as ourPlace,
  plan as ourPlan,
  type SmallPlan,
  text,
} from "./site-footer-contact-data";
import { callHref, wayTo } from "./site-footer-contact-links";
import { SiteFooterContactHours, SiteFooterContactPlan } from "./site-footer-contact-parts";

export interface SiteFooterContactProps extends Omit<SiteFooterProps, "children"> {
  /** The level of its headings. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  brand?: ReactNode;
  /** Where the logo leads. */
  home?: string;
  /** What it lacks leaves no gap. */
  place?: PlaceFacts;
  /** Other doors of yours, below the first one's address. */
  others?: readonly PlaceFacts[];
  /** When somebody answers. */
  replies?: ReactNode;
  /** Where the door is, in words. */
  where?: string;
  plan?: SmallPlan | null;
  /** Where the way leads. Default: Google Maps with the address, which is asked nothing before the press. */
  wayHref?: string;
  rights?: ReactNode;
  legal?: readonly FooterLink[];
  /** A moment that stands still, for a sample. */
  at?: InstantLike | null;
  /** The time on your server, so that its page marks today already. */
  now?: InstantLike;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

const streetOf = ({ address, name }: PlaceFacts) => address?.lines.join(", ") ?? name;

/** The last word of a business with a door: when it is open, where it is, and the number to ring. */
export function SiteFooterContact({
  headingLevel = 2,
  brand = ourBrand,
  home = "/",
  place = ourPlace,
  others = ourOthers,
  replies = text.replies,
  where = text.where,
  plan = ourPlan,
  wayHref = wayTo(place),
  rights = text.rights,
  legal = ourLegal,
  at = ourAt,
  now,
  locale = ourLocale,
  labels: ownLabels,
  className,
  ...props
}: SiteFooterContactProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { phone, email, hours, address } = place;
  const Heading = `h${headingLevel}` as "h2";
  const heading = "m-0 mb-3 font-semibold text-base/6";
  const line = [streetOf(place), [address?.postcode, address?.city].filter(Boolean).join(" ")]
    .filter(Boolean)
    .join(", ");
  const facts = { icons: false, size: "sm", copy: false, locale } as const;
  const words = { ...labels, call: labels.ringNamed };
  return (
    <SiteFooter variant="line" {...props} className={cn("[container:foot/inline-size]", className)}>
      {(phone || wayHref) && (
        // On a phone these two come first, as large as a thumb.
        <div className="mb-10 flex flex-wrap gap-3 *:max-w-full *:grow @[40rem]/foot:hidden print:hidden">
          {phone && (
            <a
              href={callHref(phone)}
              aria-label={labels.ringNamed(phone)}
              className={buttonVariants({ size: "lg" })}
            >
              <PhoneIcon />
              {labels.ring}
            </a>
          )}
          {wayHref && (
            <a
              href={wayHref}
              // Your server may know the country in it by another name than the browser.
              suppressHydrationWarning
              aria-label={labels.wayNamed(streetOf(place))}
              className={buttonVariants({ size: "lg", variant: "outline" })}
            >
              <NavigationIcon />
              {labels.way}
            </a>
          )}
        </div>
      )}
      <div
        className={cn(
          "grid min-w-0 grid-cols-1 gap-x-10 gap-y-10 @[40rem]/foot:grid-cols-3",
          plan && "@[64rem]/foot:grid-cols-[minmax(0,4fr)_repeat(3,minmax(0,2.67fr))]",
        )}
      >
        {hours && (
          <section className="min-w-0 @[64rem]/foot:col-start-2 @[64rem]/foot:row-start-1">
            <Heading className={heading}>{labels.hours}</Heading>
            <SiteFooterContactHours
              {...{ hours, locale }}
              labels={ownLabels}
              {...(at !== null ? { at } : now !== undefined && { now })}
            />
          </section>
        )}
        {(address || where) && (
          <section className="min-w-0">
            <Heading className={heading}>{labels.visit}</Heading>
            {address && (
              <ContactDetails
                place={place}
                show={["address"]}
                from={address.country}
                directionsHref={false}
                {...facts}
                labels={words}
                className="[&_dt]:sr-only"
              />
            )}
            {where && (
              <p className={cn("m-0 text-pretty text-muted-foreground", address && "mt-2")}>
                {where}
              </p>
            )}
            {wayHref && (
              <Link
                href={wayHref}
                suppressHydrationWarning
                aria-label={labels.wayNamed(streetOf(place))}
                tone="default"
                className="mt-3 inline-block @max-[40rem]/foot:hidden"
              >
                {labels.way}
              </Link>
            )}
            {others.length > 0 && (
              <div className="mt-6 grid gap-4">
                <p className="m-0 font-medium">{labels.other}</p>
                {others.map((other) => (
                  <div key={other.name} className="grid min-w-0 gap-1">
                    <Link href={other.url} tone="default" className="wrap-anywhere w-fit">
                      {other.name}
                    </Link>
                    <ContactDetails
                      place={other}
                      show={["address", "phone"]}
                      from={address?.country}
                      directionsHref={false}
                      {...facts}
                      labels={words}
                      className="gap-1 [&_dt]:sr-only"
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
        {(phone || email) && (
          <section className="min-w-0">
            <Heading className={heading}>{labels.reach}</Heading>
            <ContactDetails
              place={place}
              show={["phone", "email"]}
              {...facts}
              labels={words}
              className="[&_dt]:sr-only"
            />
            {replies && <p className="m-0 mt-2 text-pretty text-muted-foreground">{replies}</p>}
          </section>
        )}
        {plan && (
          <div className="relative isolate h-52 min-w-0 overflow-hidden rounded-xl border border-border bg-background @[40rem]/foot:order-first @[40rem]/foot:col-span-full @[64rem]/foot:col-span-1 @[64rem]/foot:col-start-1 @[64rem]/foot:row-start-1 @[64rem]/foot:h-auto @[64rem]/foot:min-h-60 print:hidden">
            <SiteFooterContactPlan
              plan={plan}
              label={labels.map(where || place.name)}
              title={place.name}
              address={line}
            />
          </div>
        )}
      </div>
      {(brand || rights || legal.length > 0) && (
        <SiteFooterBar className="mt-10">
          {brand && (
            <a
              href={home}
              className="w-fit max-w-full rounded-sm text-foreground focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-2"
            >
              {brand}
              <span className="sr-only">, {labels.home}</span>
            </a>
          )}
          {rights && <p className="m-0">{rights}</p>}
          {legal.length > 0 && (
            <nav aria-label={labels.legal}>
              <ul className="m-0 flex list-none flex-wrap gap-x-5 p-0">
                {legal.map(({ label, href }) => (
                  <li key={label}>
                    <SiteFooterLink href={href}>{label}</SiteFooterLink>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </SiteFooterBar>
      )}
    </SiteFooter>
  );
}
