import type { ComponentPropsWithoutRef, CSSProperties, ReactElement, ReactNode } from "react";
import { EMAIL_SPACE, EmailTable, emailColors, emailText } from "../../lib/email-parts.js";
import { linkTo, runsScript } from "../../lib/script-address.js";

/** A word that is longer than the line breaks. Many programs know one of the two, and some neither. */
const breaks: CSSProperties = { overflowWrap: "break-word", wordBreak: "break-word" };

interface Spaced {
  /** The space below it, in px. Default `16`. */
  space?: number | undefined;
  /** Where it stands. Default: as the section around it. */
  align?: "start" | "center" | "end" | undefined;
}

/** Its place. Margins and not padding: Outlook on Windows knows padding on table cells only. */
const place = ({ space = EMAIL_SPACE, align }: Spaced): CSSProperties => ({
  margin: `0 0 ${space}px`,
  ...(align && { textAlign: align }),
});

export interface EmailHeadingOwnProps extends Spaced {
  /** Which heading it is, for whoever has the mail read out. A mail has one of level 1. Default `1`. */
  level?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /** 24, 18 or 16px. Default: `lg` for level 1, `md` for level 2, else `sm`. */
  size?: "sm" | "md" | "lg" | undefined;
}

export type EmailHeadingProps = EmailHeadingOwnProps &
  Omit<ComponentPropsWithoutRef<"h1">, keyof EmailHeadingOwnProps>;

const headings = { sm: 16, md: 18, lg: 24 } as const;

/** A heading of a mail. */
export function EmailHeading({
  level = 1,
  size = level === 1 ? "lg" : level === 2 ? "md" : "sm",
  space,
  align,
  style,
  ...props
}: EmailHeadingProps): ReactElement {
  const Tag = `h${level}` as const;
  return (
    <Tag
      {...props}
      data-slot="email-heading"
      style={{
        ...emailText(headings[size], emailColors.text, 1.3),
        ...breaks,
        fontWeight: 600,
        ...place({ space, align }),
        ...style,
      }}
    />
  );
}

export interface EmailTextOwnProps extends Spaced {
  /** 14, 16 or 18px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** `muted` steps back. Default `"default"`. */
  tone?: "default" | "muted" | undefined;
}

export type EmailTextProps = EmailTextOwnProps &
  Omit<ComponentPropsWithoutRef<"p">, keyof EmailTextOwnProps>;

const sizes = { sm: 14, md: 16, lg: 18 } as const;
const tones = { default: emailColors.text, muted: emailColors.muted } as const;

/** A paragraph of a mail. */
export function EmailText({
  size = "md",
  tone = "default",
  space,
  align,
  style,
  ...props
}: EmailTextProps): ReactElement {
  return (
    <p
      {...props}
      data-slot="email-text"
      style={{
        ...emailText(sizes[size], tones[tone]),
        ...breaks,
        ...place({ space, align }),
        ...style,
      }}
    />
  );
}

export interface EmailLinkOwnProps {
  /** Where it leads: a whole address, with `https://` and your site. A mail has no site of its own. */
  href: string;
  /**
   * Looks like the text around it, without a line. For a title or a logo: a link among other words has to
   * be seen. Default `false`.
   */
  plain?: boolean | undefined;
}

export type EmailLinkProps = EmailLinkOwnProps &
  Omit<ComponentPropsWithoutRef<"a">, keyof EmailLinkOwnProps>;

/** A link in a mail. The text version has its address behind its words. */
export function EmailLink({
  href,
  plain = false,
  style,
  children,
  ...props
}: EmailLinkProps): ReactElement {
  const color = plain ? "inherit" : emailColors.link;
  const line = plain ? "none" : "underline";
  return (
    <a
      {...props}
      {...linkTo(href)}
      data-slot="email-link"
      data-email-problem={
        runsScript(href)
          ? "The address of an Email Link runs a script. It was left out, and its words lead nowhere."
          : undefined
      }
      style={{ color, textDecoration: line, ...breaks, ...style }}
    >
      {/* Some programs paint every link blue, but not what is in it. */}
      <span data-slot="email-link-words" style={{ color: style?.color ?? color }}>
        {children}
      </span>
    </a>
  );
}

export interface EmailListOwnProps extends Spaced {
  /** What it lists. A paragraph or a link may be one, a table not. */
  items: readonly ReactNode[];
  /** With numbers, for steps. Default `false`. */
  ordered?: boolean | undefined;
  /** 14, 16 or 18px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
}

export type EmailListProps = EmailListOwnProps &
  Omit<ComponentPropsWithoutRef<"ul">, keyof EmailListOwnProps | "children">;

/** A list in a mail, with points or with numbers. */
export function EmailList({
  items,
  ordered = false,
  size = "md",
  space,
  align,
  style,
  ...props
}: EmailListProps): ReactElement | null {
  if (!items.length) return null;
  const Tag = ordered ? "ol" : "ul";
  const text = emailText(sizes[size]);
  return (
    <Tag
      {...props}
      data-slot="email-list"
      style={{
        ...text,
        ...breaks,
        ...place({ space, align }),
        padding: 0,
        // The signs stand in the margin: Outlook puts them there, whatever the padding is.
        marginInlineStart: "24px",
        listStyleType: ordered ? "decimal" : "disc",
        ...style,
      }}
    >
      {items.map((item, at) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: a mail is drawn once, and nothing in it moves.
          key={at}
          data-slot="email-list-item"
          style={{ margin: at < items.length - 1 ? "0 0 8px" : 0 }}
        >
          {item}
        </li>
      ))}
    </Tag>
  );
}

export interface EmailDividerProps {
  /** The space above it and below it, in px. Default `16`. */
  space?: number | undefined;
}

/** A fine line between two parts of a mail. The text version has a row of dashes. */
export function EmailDivider({ space = EMAIL_SPACE }: EmailDividerProps): ReactElement {
  // No hr: Outlook draws that in a grey and a height of its own.
  return (
    <EmailTable
      data-slot="email-divider"
      data-email-text="----------"
      // What stands above has its own space below, and what follows none above.
      cell={{
        padding: `${Math.max(0, space - EMAIL_SPACE)}px 0 ${space}px`,
        fontSize: "1px",
        lineHeight: "1px",
      }}
    >
      <EmailTable
        data-slot="email-divider-line"
        cell={{ borderTop: `1px solid ${emailColors.border}`, fontSize: "1px", lineHeight: "1px" }}
      >
        {"\u00a0"}
      </EmailTable>
    </EmailTable>
  );
}
