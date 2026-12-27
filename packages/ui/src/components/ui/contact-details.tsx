import { cn } from "cn";
import {
  ClockIcon,
  InfoIcon,
  MailIcon,
  MapIcon,
  MapPinIcon,
  MessageCircleIcon,
  PhoneIcon,
  SirenIcon,
} from "lucide-react";
import { Children, forwardRef, type ReactNode } from "react";
import type { PartProps } from "../../hooks/use-part.js";
import { addressLines } from "../../lib/address-formats.js";
import { parsePhone } from "../../lib/phone-number.js";
import { directionsHref as mapHref, type PlaceFacts, phoneHref } from "../../lib/place-facts.js";
import type { CountryCode } from "../../lib/region-data.js";
import { CopyButton } from "./copy-button.js";
import {
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  DescriptionValue,
} from "./description-list.js";
import { Link } from "./link.js";
import { OpeningHours } from "./opening-hours.js";

export type { PlaceAddress, PlaceFacts, PlaceKind } from "../../lib/place-facts.js";

/** What a place's record can say about how to reach it. */
export type ContactFact = "phone" | "emergency" | "email" | "address" | "area" | "hours";

const allFacts: readonly ContactFact[] = [
  "phone",
  "emergency",
  "email",
  "address",
  "area",
  "hours",
];

export interface ContactDetailsLabels extends Record<ContactFact, string> {
  /** The name of a phone number's link. Default "Call +44 113 496 0123". */
  call: (phone: string) => string;
  /** The link below the address. Default "Get directions". */
  directions: string;
  /** Default "Copy email address". */
  copyEmail: string;
  /** Default "Copy address". */
  copyAddress: string;
}

const english: ContactDetailsLabels = {
  phone: "Phone",
  emergency: "In an emergency",
  email: "Email",
  address: "Address",
  area: "Where we work",
  hours: "Opening hours",
  call: (phone) => `Call ${phone}`,
  directions: "Get directions",
  copyEmail: "Copy email address",
  copyAddress: "Copy address",
};

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

function warnOfNoNumber(phone: string) {
  if (warned.has(phone)) return;
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  warned.add(phone);
  console.warn(
    `ContactDetail: "${phone}" isn't one phone number in digits, so nobody can call it from here. Give each number a detail of its own, and one in letters its digits in \`href\`.`,
  );
}

/**
 * A number as people write it at home still gets the country's code in its link, so that a visitor from
 * abroad reaches the place too. A short one, such as 112, stays as it is.
 */
function callHref(phone: string, country?: string): string | undefined {
  let href: string;
  try {
    href = phoneHref(phone);
  } catch {
    // It stands there as text. A wrong link would call a stranger, and an error would take the page away.
    warnOfNoNumber(phone);
    return undefined;
  }
  const [number = "", extension] = href.split(";");
  const known = country ? parsePhone(number, country.toUpperCase() as CountryCode) : null;
  if (!known?.isPossible) return href;
  return `tel:${known.value}${extension ? `;${extension}` : ""}`;
}

const mailHref = (email: string) =>
  /^[^\s@]+@[^\s@]+$/.test(email)
    ? `mailto:${encodeURI(email).replace(/[?&#]/g, encodeURIComponent)}`
    : undefined;

/** The words of plain text, and nothing for elements, whose words can't be known. */
function textOf(children: ReactNode): string | undefined {
  const parts = Children.toArray(children);
  const isText = parts.every((part) => typeof part === "string" || typeof part === "number");
  return isText ? parts.join("").trim() : undefined;
}

const kinds = {
  phone: { term: english.phone, icon: <PhoneIcon />, copyLabel: "Copy phone number" },
  email: { term: english.email, icon: <MailIcon />, copyLabel: english.copyEmail },
  address: { term: english.address, icon: <MapPinIcon />, copyLabel: english.copyAddress },
  hours: { term: english.hours, icon: <ClockIcon />, copyLabel: "Copy" },
  chat: { term: "Chat", icon: <MessageCircleIcon />, copyLabel: "Copy" },
  other: { term: "Other", icon: <InfoIcon />, copyLabel: "Copy" },
} as const;

export interface ContactDetailOwnProps {
  /**
   * What it is. A phone number and an email address as text become links by themselves, and the text of an
   * address keeps its line breaks. Default `"other"`.
   */
  kind?: "phone" | "email" | "address" | "hours" | "chat" | "other" | undefined;
  /** The word above it. Default: the kind's, in English. */
  term?: ReactNode | undefined;
  /** A line below it: when you answer, or what a call costs. */
  note?: ReactNode | undefined;
  /** Where a press leads. An address stays text and gets a link below it. Default: to call or to write. */
  href?: string | undefined;
  /**
   * What the link is called. Default: "Call" and the number, and "Get directions" below an address. Any
   * other is called by its text.
   */
  label?: string | undefined;
  /** A button that copies the text, or the text you give. Default: `true` for an email and an address. */
  copy?: boolean | string | undefined;
  /** What that button is called. Default "Copy email address", "Copy address" or "Copy phone number". */
  copyLabel?: string | undefined;
  /** An icon in place of the kind's. */
  icon?: ReactNode | undefined;
}

export type ContactDetailProps = ContactDetailOwnProps & PartProps<"div">;

/** One way to reach somebody. Without children it draws nothing, so what isn't known leaves no gap. */
export const ContactDetail = forwardRef<HTMLElement, ContactDetailProps>(function ContactDetail(
  {
    kind = "other",
    term = kinds[kind].term,
    note,
    href,
    label,
    copy = kind === "email" || kind === "address",
    copyLabel = kinds[kind].copyLabel,
    icon = kinds[kind].icon,
    className,
    children,
    ...props
  },
  ref,
) {
  const text = textOf(children);
  if (text === "") return null;

  let content = children;
  let copied = text;
  let below: ReactNode = null;
  if (kind === "address") {
    const lines = text?.split(/(?<!\s)\s*\n\s*/);
    copied = lines?.join("\n");
    content = (
      <address data-slot="contact-detail-address" className="min-w-0 not-italic">
        {lines
          ? lines.map((line, at) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: two lines can be the same, and none moves
              <span key={at} data-slot="contact-detail-line" className="block">
                {/* Each in its own direction, and apart where they are read as one. */}
                <bdi suppressHydrationWarning>{line}</bdi>{" "}
              </span>
            ))
          : children}
      </address>
    );
    const words = label ?? english.directions;
    below = href && (
      <Link
        href={href}
        variant="quiet"
        external
        standalone
        // Two places on a page have two such links.
        aria-label={lines ? `${words}: ${lines[0]}` : undefined}
        suppressHydrationWarning
      >
        {words}
      </Link>
    );
  } else {
    const isCall = kind === "phone" && text !== undefined;
    const isMail = kind === "email" && text !== undefined;
    const to = href ?? (isCall ? callHref(text) : isMail ? mailHref(text) : undefined);
    const at = isMail ? text.lastIndexOf("@") : -1;
    if (isMail && at > 0) {
      content = (
        <>
          {text.slice(0, at)}
          {/* It breaks before the @ first. A hyphen at the end of a line could be one of the address or not. */}
          <span
            data-slot="contact-detail-domain"
            className="inline-block max-w-full [text-decoration:inherit]"
          >
            {text.slice(at)}
          </span>
        </>
      );
    }
    // Numbers and mail addresses run from left to right on every page.
    const dir = (isCall || isMail) && /[\p{Nd}@]/u.test(text) ? "ltr" : undefined;
    if (to) {
      content = (
        <Link
          href={to}
          variant="quiet"
          tone="default"
          standalone
          dir={dir}
          aria-label={label ?? (isCall ? english.call(text) : at > 0 ? text : undefined)}
          // Physical sides: text-right. It runs from left to right, and its lines begin where those around it do.
          className="-my-1 min-w-0 rtl:text-right"
        >
          {content}
        </Link>
      );
    } else if (dir) content = <bdi dir={dir}>{content}</bdi>;
  }
  const copying = typeof copy === "string" ? copy : copy ? copied : undefined;

  return (
    <DescriptionItem
      ref={ref}
      data-slot="contact-detail"
      data-kind={kind}
      {...props}
      className={cn("relative", className)}
    >
      <DescriptionTerm data-slot="contact-detail-term">
        <span
          aria-hidden="true"
          data-slot="contact-detail-icon"
          className="absolute start-0 top-0 flex h-[1lh] items-center [&_svg:not([class*='size-'])]:size-4.5"
        >
          {icon}
        </span>
        {term}
      </DescriptionTerm>
      <DescriptionValue
        data-slot="contact-detail-value"
        className={cn(copying && "flex items-start gap-1")}
        suppressHydrationWarning
      >
        {content}
        {copying && (
          // As high as a line of text, so that the first line stands where it does without the button.
          <span
            data-slot="contact-detail-copy"
            className="flex h-[1lh] shrink-0 items-center print:hidden"
          >
            <CopyButton
              value={copying}
              label={copyLabel}
              size="xs"
              className="text-muted-foreground"
            />
          </span>
        )}
      </DescriptionValue>
      {below && (
        <DescriptionValue data-slot="contact-detail-link" className="text-sm/5">
          {below}
        </DescriptionValue>
      )}
      {note != null && note !== false && note !== "" && (
        <DescriptionValue
          data-slot="contact-detail-note"
          className="text-muted-foreground text-sm/5"
        >
          {note}
        </DescriptionValue>
      )}
    </DescriptionItem>
  );
});

export interface ContactDetailsOwnProps {
  /** The record of the place. A fact that it lacks leaves no gap. */
  place?: PlaceFacts | undefined;
  /** Which of its facts, in which order. Default: all, the phone first and the hours last. */
  show?: readonly ContactFact[] | undefined;
  /** A line below a fact: `{ email: "We answer within a day" }`. */
  notes?: Partial<Record<ContactFact, ReactNode>> | undefined;
  /** One below the other, or beside each other: two in a line, and three or four where they have room. Default `"rows"`. */
  layout?: "rows" | "grid" | undefined;
  /** Draws an icon for each fact. The words stand there with and without. Default `true`. */
  icons?: boolean | undefined;
  /** The size of the text, 14 or 16px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Shows the buttons that copy the email and the address of the place. Default `true`. */
  copy?: boolean | undefined;
  /** The country your visitors are in: `"GB"`. Its name is left out of the address, as on a letter that stays inside it. */
  from?: string | undefined;
  /** Where the link below the address leads: to a map of your choice, or nowhere with `false`. Default: Google Maps, which is asked nothing before a press. */
  directionsHref?: string | false | undefined;
  /** The language of the country's name, of the days and the times. Default: English for the country, the reader's for the hours. */
  locale?: Intl.LocalesArgument | undefined;
  /** Your own words. Those you leave out are English. */
  labels?: Partial<ContactDetailsLabels> | undefined;
  /** More of them, as `ContactDetail`s, after those of the place. */
  children?: ReactNode | undefined;
}

export type ContactDetailsProps = ContactDetailsOwnProps &
  Omit<PartProps<"dl">, keyof ContactDetailsOwnProps>;

/**
 * Two in a line, and all of three or four once each has 13.5rem. Between the two it jumps, so that four never
 * stand as three and one. The list can't ask itself how wide it is, so this is worked out from the widths.
 */
const columns = {
  two: "has-[>:last-child:nth-child(2)]:grid-cols-[repeat(auto-fill,minmax(min(100%,max(12rem,(100%_-_2rem)/2_-_1px)),1fr))]",
  three:
    "grid-cols-[repeat(auto-fill,minmax(min(100%,max(12rem,clamp((100%_-_4rem)/3_-_1px,(45rem_-_100%)*999,(100%_-_2rem)/2_-_1px))),1fr))]",
  four: "has-[>:last-child:is(:nth-child(4),:nth-child(7),:nth-child(8))]:grid-cols-[repeat(auto-fill,minmax(min(100%,max(12rem,clamp((100%_-_6rem)/4_-_1px,(60rem_-_100%)*999,(100%_-_2rem)/2_-_1px))),1fr))]",
};

/**
 * The ways to reach a place, as facts that people can press, copy and read. Give it the record of the place,
 * or `ContactDetail`s, or both.
 */
export const ContactDetails = forwardRef<HTMLElement, ContactDetailsProps>(function ContactDetails(
  {
    place,
    show = allFacts,
    notes,
    layout = "rows",
    icons = true,
    size = "md",
    copy = true,
    from,
    directionsHref,
    locale,
    labels,
    className,
    children,
    ...props
  },
  ref,
) {
  const words = { ...english, ...labels };
  const call = (fact: "phone" | "emergency", number: string | undefined) =>
    number && (
      <ContactDetail
        key={fact}
        kind="phone"
        term={words[fact]}
        icon={fact === "emergency" ? <SirenIcon /> : undefined}
        href={callHref(number, place?.address?.country)}
        label={words.call(number.trim())}
        note={notes?.[fact]}
      >
        {number}
      </ContactDetail>
    );

  function draw(fact: ContactFact) {
    if (!place) return null;
    const { address, area, email, hours } = place;
    const shared = { term: words[fact], note: notes?.[fact] };
    if (fact === "phone") return call(fact, place.phone);
    if (fact === "emergency") return call(fact, place.emergencyPhone);
    if (fact === "email") {
      return (
        <ContactDetail key={fact} kind="email" {...shared} copy={copy} copyLabel={words.copyEmail}>
          {email}
        </ContactDetail>
      );
    }
    if (fact === "address" && address) {
      const [line1, line2, ...others] = address.lines;
      const { city, region, postcode: postalCode, country } = address;
      const parts = { line1, line2, line3: others.join("\n"), city, region, postalCode, country };
      const to = directionsHref ?? mapHref(place);
      return (
        <ContactDetail
          key={fact}
          kind="address"
          {...shared}
          href={to || undefined}
          label={words.directions}
          copy={copy}
          copyLabel={words.copyAddress}
        >
          {addressLines(parts, { from, locale: locale ?? "en" }).join("\n")}
        </ContactDetail>
      );
    }
    if (fact === "area" && area?.length) {
      const list = new Intl.ListFormat(locale ?? "en", { type: "conjunction" });
      return (
        <ContactDetail key={fact} {...shared} icon={<MapIcon />}>
          {list.format(area)}
        </ContactDetail>
      );
    }
    if (fact === "hours" && hours) {
      return (
        <ContactDetail key={fact} kind="hours" {...shared}>
          <OpeningHours hours={hours} size={size} locale={locale} className="mt-0.5" />
        </ContactDetail>
      );
    }
    return null;
  }

  return (
    <DescriptionList
      ref={ref}
      size={size === "sm" ? "md" : "lg"}
      data-slot="contact-details"
      data-layout={layout}
      data-size={size}
      {...props}
      className={cn(
        size === "sm"
          ? "gap-y-(--glowyx-contact-details-gap,--spacing(4))"
          : "gap-y-(--glowyx-contact-details-gap,--spacing(6))",
        layout === "grid" && ["gap-x-8", columns.two, columns.three, columns.four],
        icons
          ? layout === "grid"
            ? "[:where(&)>:not(br)]:pt-7.5"
            : "[:where(&)>:not(br)]:ps-7.5"
          : "[&_[data-slot=contact-detail-icon]]:hidden",
        className,
      )}
    >
      {[...new Set(show)].map(draw)}
      {children}
    </DescriptionList>
  );
});
