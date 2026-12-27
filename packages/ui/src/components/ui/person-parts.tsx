"use client";

import { cn } from "cn";
import { CircleUserRoundIcon, GlobeIcon, MailIcon, PhoneIcon, UserRoundIcon } from "lucide-react";
import {
  createContext,
  createElement,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useContext,
  useMemo,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { formatPhone, phoneHref } from "../../lib/place-facts.js";
import { safeUrl } from "../../lib/safe-url.js";
import { textClasses } from "../../lib/type-classes.js";
import { IconButton } from "./icon-button.js";
import { Image } from "./image.js";
import { Link } from "./link.js";
import { LinkArea, LinkOverlay } from "./link-overlay.js";
import { SectionItemTitle } from "./section-parts.js";

/** A way to reach somebody, or a page of theirs. */
export interface PersonLink {
  /** `profile` is their page at another site, such as a network. */
  kind: "email" | "phone" | "website" | "profile";
  /** Where it leads. For `email` and `phone` the bare address or number will do. */
  href: string;
  /** Which one it is: "mobile", "Harbour Social". A profile needs one, as no icon of ours says where it is. */
  label?: string | undefined;
  /** In place of our icon, such as the mark of a network. This library has none of those. */
  icon?: ReactNode | undefined;
}

/**
 * Somebody on a team page. The parts draw the name, the pronouns, the role, the text, the links and the
 * picture. The rest is for the page itself: its filters, its headings, the lines it writes.
 */
export interface Person {
  /** Tells two people with one name apart. */
  id: string;
  name: string;
  /** What they do: "Head of boats". */
  role?: string | undefined;
  team?: string | undefined;
  /** Where they work: "Porto". */
  place?: string | undefined;
  /** The zone of the place: "Europe/Lisbon". */
  timeZone?: string | undefined;
  /** A sentence or two, for a card. */
  text?: string | undefined;
  /** The long text, for a page about them. */
  bio?: string | undefined;
  /** "she/her". */
  pronouns?: string | undefined;
  languages?: readonly string[] | undefined;
  /** The page about them. */
  href?: string | undefined;
  links?: readonly PersonLink[] | undefined;
  /**
   * The address of a photo, or an element that fills the box: a `SamplePortrait`, the image of a
   * framework. Without one the initials take its place.
   */
  picture?: string | ReactElement | undefined;
  /**
   * What must stay in sight when the photo is cut, as fractions of its width and height from the upper
   * left: `{ x: 0.5, y: 0.3 }` for a face in the upper third.
   */
  focalPoint?: { x: number; y: number } | undefined;
}

type Layout = "top" | "start" | "over";
type Size = "sm" | "md" | "lg";
type Shape = "rounded" | "circle";
type Ratio = "1/1" | "4/5" | "3/4";
type Level = 1 | 2 | 3 | 4 | 5 | 6 | null;
type Part = "role" | "text" | "links";

/** The names of the links. Each function gets the person's name, and the link's own label if it has one. */
export interface PersonLabels {
  /** Default "Write to Ines Farrow". */
  email: (name: string, label?: string) => string;
  /** Default "Call Ines Farrow", or "Call Ines Farrow, mobile". */
  phone: (name: string, label?: string) => string;
  /** Default "Website of Ines Farrow". */
  website: (name: string, label?: string) => string;
  /** Default "Ines Farrow on Harbour Social". */
  profile: (name: string, label?: string) => string;
}

const more = (label: string | undefined) => (label ? `, ${label}` : "");

const englishLabels: PersonLabels = {
  email: (name, label) => `Write to ${name}${more(label)}`,
  phone: (name, label) => `Call ${name}${more(label)}`,
  website: (name, label) => `Website of ${name}${more(label)}`,
  profile: (name, label) => (label ? `${name} on ${label}` : `Profile of ${name}`),
};

interface Card {
  person?: Person | undefined;
  href?: string | undefined;
  size: Size;
  shape: Shape;
  ratio: Ratio;
  /** The words lie on the picture, so they are white. */
  over: boolean;
  /** The words stand in the middle, under a round picture. */
  centred: boolean;
  headingLevel?: Level | undefined;
  labels: PersonLabels;
}

const CardContext = createContext<Card>({
  size: "md",
  shape: "rounded",
  ratio: "4/5",
  over: false,
  centred: false,
  labels: englishLabels,
});

export interface PersonMediaOwnProps {
  /** Default: that of the card. */
  person?: Person | undefined;
  /** The shape of the box, which any picture fills. Default: that of the card, or `"4/5"`. */
  ratio?: Ratio | undefined;
  /** A `circle` is always `1/1`. Default: that of the card, or `"rounded"`. */
  shape?: Shape | undefined;
  /** Loads the photo at once. For the first of a page, which people wait for. Default `false`. */
  priority?: boolean | undefined;
}

export type PersonMediaProps = PersonMediaOwnProps & PartProps<"div">;

const ratios = { "1/1": "aspect-square", "4/5": "aspect-4/5", "3/4": "aspect-3/4" } as const;

/** What stands in the box when there is no photo: as large as the box allows, and never a grey hole. */
function Initials({ name }: { name: string | undefined }) {
  return (
    <span
      data-slot="person-initials"
      aria-hidden="true"
      className="absolute inset-0 flex items-center justify-center bg-[color-mix(in_oklab,--theme(--color-primary)_calc(12%_+_10%_*_var(--glow-dark,0)),--theme(--color-card))] [container-type:size]"
    >
      <span
        data-slot="person-initials-text"
        className="select-none font-medium text-[color-mix(in_oklab,--theme(--color-primary)_55%,--theme(--color-foreground))] text-[length:min(34cqmin,6rem)] leading-none [&>svg]:size-[1.2em]"
      >
        {initialsOf(name) || <UserRoundIcon strokeWidth={1.5} />}
      </span>
    </span>
  );
}

/**
 * Somebody's picture in a box of one shape, whatever shape the photo has. Children take its place, such
 * as the image of a framework. Without any, or when it can't be loaded, the initials stand in the box.
 */
export const PersonMedia = forwardRef<HTMLElement, PersonMediaProps>(function PersonMedia(
  { person: own, ratio, shape, priority = false, children, ...props },
  ref,
) {
  const card = useContext(CardContext);
  const person = own ?? card.person;
  const round = (shape ?? card.shape) === "circle";
  const picture = person?.picture;
  const initials = <Initials name={person?.name} />;
  return usePart(
    "div",
    "person-media",
    cn(
      "relative min-w-0 overflow-clip",
      round
        ? "aspect-square rounded-full"
        : [
            ratios[ratio ?? card.ratio],
            // A quarter of a small box, which the theme's corner would make a circle of.
            "rounded-[min(25%,var(--glowyx-person-parts-radius,var(--glowyx-radius-media,--theme(--radius-xl))))]",
          ],
      "[&>:is(img,svg,picture,video)]:absolute [&>:is(img,svg,picture,video)]:inset-0 [&>:is(img,svg,picture,video)]:aspect-auto [&>:is(img,svg,picture,video)]:size-full [&>:is(img,video)]:object-cover",
      // A white wall behind somebody ends somewhere on a white page.
      "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:border after:border-foreground/10 forced-colors:after:border-[CanvasText]",
      // A step brighter with the mouse on the card's link, and nothing moves.
      "transition-[filter] duration-200 motion-reduce:transition-none [[data-link-area]:has([data-slot=link-overlay]:hover)_&]:brightness-105",
    ),
    {
      ...props,
      children:
        children ??
        (typeof picture === "string" && picture ? (
          <Image
            src={picture}
            // The name stands beside it.
            alt=""
            ratio={1}
            shape="square"
            focalPoint={person?.focalPoint}
            fallback={initials}
            loading={priority ? "eager" : "lazy"}
            className="absolute inset-0 aspect-auto size-full"
          />
        ) : (
          picture || initials
        )),
    },
    ref,
    { "data-shape": round ? "circle" : "rounded" },
  );
});

export interface PersonNameOwnProps {
  /** Default: that of the card. */
  person?: Person | undefined;
  /** `null` makes it a paragraph, for a long list. Default: one below the title of the Section it stands in. */
  headingLevel?: Level | undefined;
  /** Where the name leads. `null` for nowhere. Default: the address of the card, or the person's. */
  href?: string | null | undefined;
}

export type PersonNameProps = PersonNameOwnProps & PartProps<"h3">;

/** Smaller than the name of a feature: it stands below a face, which people look at first. */
const names = {
  sm: textClasses({ size: "label", weight: "semibold" }),
  md: cn(textClasses({ size: "body", weight: "semibold" }), "leading-snug"),
  lg: "",
} as const;

/** The name, a heading with the one link that the card opens. Children take the name's place. */
export const PersonName = forwardRef<HTMLElement, PersonNameProps>(function PersonName(
  { person: own, headingLevel, href: ownHref, className, children, ...props },
  ref,
) {
  const card = useContext(CardContext);
  const person = own ?? card.person;
  const level = headingLevel === undefined ? card.headingLevel : headingLevel;
  const href = ownHref === undefined ? (own ? own.href : card.href) : ownHref;
  const white = card.over;
  const pronouns = children === undefined && person?.pronouns;
  const name = <bdi translate="no">{children ?? person?.name}</bdi>;
  return (
    <SectionItemTitle
      ref={ref}
      data-slot="person-name"
      size={card.size === "lg" ? "md" : "sm"}
      render={level === null ? <p /> : level && createElement(`h${level}`)}
      className={cn(names[card.size], white && "text-white", className)}
      {...props}
    >
      {href ? (
        <LinkOverlay
          href={href}
          variant="quiet"
          tone="default"
          className={cn(white && "text-white")}
        >
          {name}
        </LinkOverlay>
      ) : (
        name
      )}
      {pronouns && (
        <>
          {" "}
          <span
            data-slot="person-pronouns"
            className={cn(
              "whitespace-nowrap font-normal text-[0.8125em]",
              white ? "text-white" : "text-muted-foreground",
            )}
          >
            {pronouns}
          </span>
        </>
      )}
    </SectionItemTitle>
  );
});

export interface PersonRoleOwnProps {
  /** Default: that of the card. */
  person?: Person | undefined;
}

export type PersonRoleProps = PersonRoleOwnProps & PartProps<"p">;

const texts = { sm: "body-sm", md: "body-sm", lg: "body" } as const;

/** What somebody does, directly under the name. Children take its place. Somebody without a role has none. */
export const PersonRole = forwardRef<HTMLElement, PersonRoleProps>(function PersonRole(
  { person: own, ...props },
  ref,
) {
  const card = useContext(CardContext);
  const children = props.children ?? (own ?? card.person)?.role;
  const role = usePart(
    "p",
    "person-role",
    cn(
      "wrap-break-word",
      textClasses({ size: texts[card.size], tone: "muted", wrap: "pretty" }),
      card.over && "text-white",
    ),
    { ...props, children },
    ref,
  );
  return children ? role : null;
});

export interface PersonTextOwnProps {
  /** Default: that of the card. */
  person?: Person | undefined;
  /** Cuts it after so many lines. By default it isn't cut. */
  lines?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
}

export type PersonTextProps = PersonTextOwnProps & PartProps<"p">;

/** A sentence or two about somebody. Children take its place. Without any it draws nothing. */
export const PersonText = forwardRef<HTMLElement, PersonTextProps>(function PersonText(
  { person: own, lines, ...props },
  ref,
) {
  const card = useContext(CardContext);
  const children = props.children ?? (own ?? card.person)?.text;
  const text = usePart(
    "p",
    "person-text",
    cn(
      "wrap-break-word",
      textClasses({ size: texts[card.size], tone: "default", wrap: "pretty", lines }),
      card.over && "text-white",
    ),
    { ...props, children },
    ref,
  );
  return children ? text : null;
});

export interface PersonLinksOwnProps {
  /** Default: that of the card. */
  person?: Person | undefined;
  /** Default: those of the person. */
  links?: readonly PersonLink[] | undefined;
  /** Buttons with an icon, or the address, the number and the site written out. Default `"icons"`. */
  show?: "icons" | "text" | undefined;
  /** The names of the links, for another language. */
  labels?: Partial<PersonLabels> | undefined;
}

export type PersonLinksProps = PersonLinksOwnProps & Omit<PartProps<"div">, "children">;

const icons = {
  email: <MailIcon aria-hidden="true" />,
  phone: <PhoneIcon aria-hidden="true" />,
  website: <GlobeIcon aria-hidden="true" />,
  profile: <CircleUserRoundIcon aria-hidden="true" />,
} as const;

/** Where a link leads, and nothing for one that can't be followed or would run in the page. */
function hrefOf({ kind, href }: PersonLink): string | undefined {
  const given = href?.trim();
  if (!given) return undefined;
  let address: string | undefined = given;
  if (!/^(?:[a-z][a-z\d+.-]*:|[/#?.])/i.test(given)) {
    if (kind === "email") address = `mailto:${given}`;
    if (kind === "phone") {
      try {
        address = phoneHref(given);
      } catch {
        // Not one number in digits: a wrong link would call a stranger.
        return undefined;
      }
    }
  }
  return safeUrl(address, { schemes: ["http", "https", "mailto", "tel"] })?.href;
}

/** What a link shows when it is written out: an address as people say it. */
function wordsOf({ kind, href, label }: PersonLink): string {
  const plain = href.trim().replace(/^(?:mailto:|tel:|https?:\/\/(?:www\.)?)/i, "");
  if (kind === "phone") return formatPhone(plain);
  if (kind === "email") return plain.split("?", 1)[0] ?? "";
  return label ?? plain.replace(/\/$/, "");
}

/**
 * The ways to reach somebody. They are always there, never only under a mouse, and each has a name with
 * the person in it. The addresses stand in the page as they are.
 */
export const PersonLinks = forwardRef<HTMLElement, PersonLinksProps>(function PersonLinks(
  { person: own, links, show = "icons", labels: ownLabels, ...props },
  ref,
) {
  const card = useContext(CardContext);
  const person = own ?? card.person;
  const labels = { ...card.labels, ...ownLabels };
  const white = card.over;
  const written = show === "text";
  const shown = (links ?? person?.links ?? []).flatMap((link) => {
    const to = hrefOf(link);
    // A kind from somebody's data that isn't one of ours is a page somewhere.
    return to ? [{ ...link, kind: link.kind in icons ? link.kind : ("profile" as const), to }] : [];
  });

  const draw = ({ to, ...link }: (typeof shown)[number]) => {
    const { kind, label } = link;
    const name = labels[kind](person?.name ?? "", label);
    const icon = link.icon ?? icons[kind];
    // People who speak to their computer say the words that they see.
    const named = (words: string) => (name.includes(words) ? name : undefined);
    if (written) {
      const words = wordsOf(link);
      return (
        <>
          <span
            data-slot="person-link-icon"
            aria-hidden="true"
            className={cn(
              "flex h-[1lh] shrink-0 items-center [&_svg]:size-4",
              !white && "text-muted-foreground",
            )}
          >
            {icon}
          </span>
          <span data-slot="person-link-text" className="wrap-anywhere min-w-0">
            <Link
              href={to}
              variant="quiet"
              tone="default"
              aria-label={named(words)}
              className={cn("me-1", white && "text-white")}
            >
              {/* A number begins with its plus in a page from right to left too. */}
              <bdi dir={words === label ? undefined : "ltr"}>{words}</bdi>
            </Link>
            {label && label !== words && (
              <>
                {" "}
                <span
                  data-slot="person-link-label"
                  className={cn(!white && "text-muted-foreground")}
                >
                  {label}
                </span>
              </>
            )}
          </span>
        </>
      );
    }
    const classes = white ? "text-white hover:bg-white/20" : "";
    // No icon of ours says at which site a profile is, so its label stands beside it.
    if (kind === "profile" && label && !link.icon) {
      return (
        <a
          data-slot="person-link"
          href={to}
          aria-label={named(label)}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "max-w-full gap-1.5 px-2 pointer-coarse:h-11 pointer-coarse:px-3.5",
            classes,
          )}
        >
          {icon}
          <span data-slot="person-link-label" className="truncate">
            {label}
          </span>
        </a>
      );
    }
    return (
      <IconButton
        label={name}
        size="sm"
        render={<a href={to} />}
        className={cn("pointer-coarse:size-11", classes)}
      >
        {icon}
      </IconButton>
    );
  };

  // One alone is no list: "list, one item" says nothing.
  const many = shown.length > 1;
  const row = written
    ? "flex min-w-0 items-start gap-2 pointer-coarse:py-2.5"
    : "flex min-w-0 max-w-full";
  const list = usePart(
    many ? "ul" : "div",
    "person-links",
    cn(
      "flex min-w-0",
      written
        ? ["flex-col gap-1.5 pointer-coarse:gap-0", textClasses({ size: "body-sm" })]
        : [
            "flex-wrap gap-1",
            // The first icon stands under the first letter of the name, and not its button.
            card.centred ? "justify-center" : "-ms-2 pointer-coarse:-ms-3.5",
          ],
    ),
    {
      ...props,
      children: shown.map((link, i) =>
        many ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: two can lead to one address, and none has a state
          <li key={i} data-slot="person-links-item" className={row}>
            {draw(link)}
          </li>
        ) : (
          <div key="only" data-slot="person-links-item" className={row}>
            {draw(link)}
          </div>
        ),
      ),
    } as PartProps<"div">,
    ref,
    // Safari takes a list without marks for none, unless its role is written.
    { "data-show": show, ...(many && { role: "list" }) },
  );
  return shown.length > 0 ? list : null;
});

export interface PersonCardOwnProps {
  person: Person;
  /**
   * Where the picture is: above, beside the text, or under it, with the name on the picture's foot.
   * Default `"top"`.
   */
  layout?: Layout | undefined;
  /** The size of the words, and of a picture that is round or beside them. Default `"md"`. */
  size?: Size | undefined;
  /** The shape of the picture's box. Default `"4/5"`, and `"1/1"` with `layout="start"`. */
  ratio?: Ratio | undefined;
  /** A `circle` is always `1/1`, and has the words in the middle under it. Default `"rounded"`. */
  shape?: Shape | undefined;
  /** What stands in it besides the name. Default: all, and with `layout="over"` no text. */
  show?: readonly Part[] | undefined;
  /** A `PersonMedia` of your own in place of the picture. `null` for a card without one. */
  media?: ReactNode | undefined;
  /** Makes the name a link whose surface covers the card. Default: the person's `href`. */
  href?: string | undefined;
  /**
   * The whole card opens the page. Without it only the name does, and people can select the text. Default
   * `true`.
   */
  cover?: boolean | undefined;
  /**
   * The level of the name. `null` makes it a paragraph, for a long list. Default: one below the title of
   * the Section it stands in.
   */
  headingLevel?: Level | undefined;
  /** The names of the links, for another language. */
  labels?: Partial<PersonLabels> | undefined;
}

export type PersonCardProps = PersonCardOwnProps & PartProps<"div">;

const usual: readonly Part[] = ["role", "text", "links"];

const grids: Readonly<Record<Layout, string>> = {
  top: "grid-rows-[auto_minmax(0,1fr)]",
  start: "grid-cols-[auto_minmax(0,1fr)]",
  over: "overflow-clip rounded-[inherit]",
};

const gaps = {
  top: { sm: "gap-y-2.5", md: "gap-y-3.5", lg: "gap-y-5" },
  start: { sm: "gap-x-3", md: "gap-x-4", lg: "gap-x-4 @md/person:gap-x-6 @2xl/person:gap-x-8" },
  over: { sm: "", md: "", lg: "" },
} as const;

const circles = { sm: "w-24", md: "w-36", lg: "w-48" } as const;
const thumbs = { sm: "w-10", md: "w-20", lg: "w-20 @md/person:w-40 @2xl/person:w-48" } as const;

/**
 * White words on a dark veil over the picture's foot. It belongs to the words, so it is as high as they
 * are. White on it has 5.7:1 on a white photo at its first line, and more further down. Forced colours take
 * it away, and there the words get a ground of their own.
 */
const veil =
  "dark z-1 self-end bg-[linear-gradient(to_top,rgb(0_0_0/0.8),rgb(0_0_0/0.6)_calc(100%-3.5rem),rgb(0_0_0/0.2)_calc(100%-1.5rem),transparent)] pt-14 text-white [print-color-adjust:exact] forced-colors:rounded-b-[inherit] forced-colors:border forced-colors:border-t-0 forced-colors:bg-[Canvas] forced-colors:bg-none forced-colors:pt-3";
const veilPads = { sm: "px-3 pb-3", md: "px-4 pb-4", lg: "px-6 pb-6" } as const;

/**
 * Somebody on a team page. The name comes first for a screen reader, the picture first for the eye.
 * Children take the place of all the text. In a list pass `render={<li />}`.
 */
export const PersonCard = forwardRef<HTMLElement, PersonCardProps>(function PersonCard(
  {
    person,
    layout = "top",
    size = "md",
    shape = "rounded",
    ratio = layout === "start" ? "1/1" : "4/5",
    show = layout === "over" ? ["role", "links"] : usual,
    media,
    href = person.href,
    cover = true,
    headingLevel,
    labels: ownLabels,
    children,
    ...props
  },
  ref,
) {
  const outer = useContext(CardContext).labels;
  const pictured = media !== null;
  const over = pictured && layout === "over";
  const centred = pictured && layout === "top" && shape === "circle";
  const card = useMemo<Card>(
    () => ({
      person,
      href,
      size,
      shape,
      ratio,
      over,
      centred,
      headingLevel,
      labels: { ...outer, ...ownLabels },
    }),
    [person, href, size, shape, ratio, over, centred, headingLevel, outer, ownLabels],
  );
  const Root = cover ? LinkArea : Plain;
  return (
    <Root
      ref={ref}
      data-slot="person-card"
      data-layout={layout}
      data-size={size}
      {...props}
      className={cn(
        "block h-full min-w-0",
        // For the focus ring around the card. Without either the caller's lines between rows stay straight.
        (href || over) &&
          "rounded-(--glowyx-person-parts-radius,var(--glowyx-radius-media,--theme(--radius-xl)))",
        layout === "start" && size === "lg" && "@container/person w-full",
        props.className,
      )}
    >
      <CardContext.Provider value={card}>
        <div
          data-slot="person-card-body"
          className={cn("grid h-full", pictured && [grids[layout], gaps[layout][size]])}
        >
          <div
            data-slot="person-card-text"
            className={cn(
              "flex min-w-0",
              // On the picture the links stand at the end of the name's line: less of it is veiled.
              over && !children ? "flex-wrap items-end gap-x-3" : "flex-col",
              pictured && layout === "top" && "row-start-2",
              pictured && layout === "start" && "col-start-2 self-center",
              over && ["col-start-1 row-start-1", veil, veilPads[size]],
              centred && "text-center",
            )}
          >
            {children ?? (
              <>
                <div data-slot="person-card-words" className="min-w-0 max-w-full grow">
                  <PersonName />
                  {show.includes("role") && <PersonRole className="mt-0.5" />}
                  {show.includes("text") && (
                    <PersonText className={size === "lg" ? "mt-3" : "mt-2"} />
                  )}
                </div>
                {show.includes("links") && (
                  // At the end of the card, so that those of a row of cards are in line.
                  <PersonLinks
                    className={over ? "-mb-1.5 pt-1" : size === "lg" ? "pt-3" : "pt-2"}
                  />
                )}
              </>
            )}
          </div>
          {pictured && (
            <div
              data-slot="person-card-media"
              className={cn(
                "row-start-1 min-w-0",
                centred && ["mx-auto max-w-full", circles[size]],
                layout === "start" && ["self-start", thumbs[size]],
                // As high as the words, should they be higher than the picture. Safari forgets the ratio of
                // a box that is stretched.
                over && "col-start-1 *:min-h-full",
              )}
            >
              {media ?? <PersonMedia />}
            </div>
          )}
        </div>
      </CardContext.Provider>
    </Root>
  );
});

/** The card without a cover. */
const Plain = forwardRef<HTMLElement, PartProps<"div">>(function Plain(props, ref) {
  return usePart("div", "person-card", "", props, ref);
});
