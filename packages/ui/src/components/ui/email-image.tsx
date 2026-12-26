import type { ComponentPropsWithoutRef, CSSProperties, ReactElement } from "react";
import { initialsOf } from "../../lib/avatar-initials.js";
import {
  EMAIL_SPACE,
  EmailTable,
  emailColors,
  emailRadius,
  emailText,
} from "../../lib/email-parts.js";
import { EmailLink } from "./email-text.js";

interface Drawing {
  src: string;
  /** Another one for programs that are dark: a logo in white. */
  srcDark?: string | undefined;
  /** Its size in the mail, in px. Save the picture at twice that, for sharp screens. */
  width: number;
  height?: number | undefined;
  alt: string;
  style: CSSProperties;
}

/** The picture, or two of which one is seen. */
function draw({ srcDark, style, ...picture }: Drawing, slot: string) {
  const own: CSSProperties = {
    // Inline, so that it stands where the text of its section does.
    display: srcDark ? "var(--glowyx-email-day)" : "inline-block",
    // Not `max-width: 100%`: in a table that holds for a picture and not for the words of a blocked one,
    // which would push the whole mail wider than the phone.
    width: "100%",
    maxWidth: `${picture.width}px`,
    // Not its height in px, which would cut the words of a blocked one off.
    height: "auto",
    // What a browser leaves of a picture that isn't there is as high as its words.
    ...(picture.height && { aspectRatio: `${picture.width} / ${picture.height}` }),
    border: 0,
    verticalAlign: "top",
    ...style,
  };
  return (
    <>
      <img {...picture} data-slot={slot} alt={picture.alt} style={own} />
      {srcDark ? (
        <img
          {...picture}
          src={srcDark}
          alt={picture.alt}
          data-slot={`${slot}-dark`}
          data-email-outlook="none"
          data-email-text=""
          style={{ ...own, display: "var(--glowyx-email-night)" }}
        />
      ) : null}
    </>
  );
}

const link = (picture: ReactElement, href: string | undefined) =>
  href ? (
    <EmailLink href={href} plain>
      {picture}
    </EmailLink>
  ) : (
    picture
  );

export interface EmailImageOwnProps {
  /** A whole address, with `https://`. A PNG, JPEG or GIF: Outlook on Windows shows no WebP. */
  src: string;
  /** Another picture for programs that are dark. Many show the first one there too. */
  srcDark?: string | undefined;
  /** What it shows, for whoever doesn't see it: many programs block pictures at first. `""` for decoration. */
  alt: string;
  /** How wide it is in the mail, in px. It gets narrower with its column. Save it at twice that. */
  width: number;
  /**
   * How high it is then. With it, the place keeps its size while the picture is blocked, in programs that
   * know `aspect-ratio`. In others, such as Gmail, it may be as high as its words.
   */
  height?: number | undefined;
  /** Makes it a link. Its name is `alt`, so that says where it leads. */
  href?: string | undefined;
  /** With the corners of the theme. Default `true`. */
  rounded?: boolean | undefined;
  /**
   * The colour of its place while it is blocked. It is behind the picture too: `"transparent"` for one
   * that is see-through. Default: the ground of the mail.
   */
  background?: string | undefined;
  /** The space below it, in px. Default `16`. */
  space?: number | undefined;
}

export type EmailImageProps = EmailImageOwnProps &
  Omit<ComponentPropsWithoutRef<"table">, keyof EmailImageOwnProps | "children" | "align">;

/** A picture in a mail. While a program blocks it, its words stand in its place. */
export function EmailImage({
  src,
  srcDark,
  alt,
  width,
  height,
  href,
  rounded = true,
  background = emailColors.background,
  space = EMAIL_SPACE,
  ...props
}: EmailImageProps): ReactElement {
  const style: CSSProperties = {
    ...emailText(14, emailColors.muted),
    backgroundColor: background,
    ...(rounded && { borderRadius: emailRadius }),
  };
  return (
    <EmailTable
      {...props}
      data-slot="email-image"
      // Decoration is no link: nobody could say where that leads.
      cell={{ padding: `0 0 ${space}px` }}
    >
      {link(
        draw({ src, srcDark, alt, width, height, style }, "email-image-picture"),
        alt ? href : undefined,
      )}
    </EmailTable>
  );
}

export interface EmailLogoOwnProps {
  /** Your name. It stands there in bold type while pictures are blocked, or when there is no `src`. */
  name: string;
  /** A whole address, with `https://`. */
  src?: string | undefined;
  /** A light one for programs that are dark. */
  srcDark?: string | undefined;
  /** How wide it is, in px. Default `120`. */
  width?: number | undefined;
  height?: number | undefined;
  /** Your site. */
  href?: string | undefined;
  /** The space below it, in px. Default `16`. */
  space?: number | undefined;
}

export type EmailLogoProps = EmailLogoOwnProps &
  Omit<ComponentPropsWithoutRef<"table">, keyof EmailLogoOwnProps | "children" | "align">;

/** Whose mail it is: a logo, and the name where there is none. */
export function EmailLogo({
  name,
  src,
  srcDark,
  width = 120,
  height,
  href,
  space = EMAIL_SPACE,
  ...props
}: EmailLogoProps): ReactElement {
  const type: CSSProperties = { ...emailText(18, emailColors.text, 1.3), fontWeight: 600 };
  return (
    <EmailTable {...props} data-slot="email-logo" cell={{ ...type, padding: `0 0 ${space}px` }}>
      {link(
        src ? (
          draw(
            {
              src,
              srcDark,
              alt: name,
              width,
              height,
              style: type,
            },
            "email-logo-picture",
          )
        ) : (
          <span data-slot="email-logo-name">{name}</span>
        ),
        href,
      )}
    </EmailTable>
  );
}

export interface EmailPerson {
  name: string;
  /** A square picture, as a whole address. Without one, the person's initials stand there. */
  src?: string | undefined;
}

export interface EmailAvatarRowOwnProps {
  people: readonly EmailPerson[];
  /** How large each is, in px. Default `36`. */
  size?: number | undefined;
  /** How many are drawn. The others are counted. Default `4`. */
  limit?: number | undefined;
  /** What the count is called where it isn't drawn: read out, and in the text version. */
  moreLabel?: ((count: number) => string) | undefined;
  /** The space below them, in px. Default `16`. */
  space?: number | undefined;
}

export type EmailAvatarRowProps = EmailAvatarRowOwnProps &
  Omit<ComponentPropsWithoutRef<"table">, keyof EmailAvatarRowOwnProps | "children" | "align">;

/** Who is in it: small round pictures beside each other. */
export function EmailAvatarRow({
  people,
  size = 36,
  limit = 4,
  moreLabel = (count) => `and ${count} more`,
  space = EMAIL_SPACE,
  ...props
}: EmailAvatarRowProps): ReactElement | null {
  if (!people.length) return null;
  // One more takes no more room than the count of one.
  const shown = people.length === limit + 1 ? people : people.slice(0, limit);
  const rest = people.length - shown.length;
  const box: CSSProperties = {
    ...emailText(Math.max(12, Math.round(size * 0.36)), emailColors.text),
    display: "inline-block",
    width: `${size}px`,
    height: `${size}px`,
    lineHeight: `${size}px`,
    borderRadius: `${size}px`,
    marginInlineEnd: "6px",
    marginBottom: "6px",
    backgroundColor: emailColors.border,
    fontWeight: 600,
    textAlign: "center",
    verticalAlign: "top",
    overflow: "hidden",
  };
  const words = [...shown.map(({ name }) => name), ...(rest ? [moreLabel(rest)] : [])];
  return (
    <EmailTable
      {...props}
      data-slot="email-avatar-row"
      data-email-text={words.join(", ")}
      cell={{ padding: `0 0 ${Math.max(0, space - 6)}px` }}
    >
      {shown.map(({ name, src }, at) =>
        src ? (
          <img
            // biome-ignore lint/suspicious/noArrayIndexKey: two people may have one name, and nothing in a mail moves.
            key={at}
            data-slot="email-avatar-row-picture"
            src={src}
            alt={name}
            width={size}
            height={size}
            style={{ ...box, border: 0 }}
          />
        ) : (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: as above.
            key={at}
            data-slot="email-avatar-row-initials"
            role="img"
            aria-label={name}
            style={box}
          >
            {initialsOf(name)}
          </span>
        ),
      )}
      {rest ? (
        <span
          data-slot="email-avatar-row-more"
          role="img"
          aria-label={moreLabel(rest)}
          style={{ ...box, backgroundColor: "transparent", color: emailColors.muted }}
        >
          {`+${rest}`}
        </span>
      ) : null}
    </EmailTable>
  );
}
