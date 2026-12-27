import type { ComponentPropsWithoutRef, CSSProperties, ReactElement, ReactNode } from "react";
import { formatColor, parseColor } from "../../lib/color-math.js";
import { EmailTable, emailColors, emailRadius, emailText } from "../../lib/email-parts.js";

/** The look of a mail. Each colour is one that CSS can write by itself: hex, rgb, hsl, oklch or a name. */
export interface EmailTheme {
  /** The ground around the card, and a `muted` section. */
  background?: string | undefined;
  /** The card. */
  card?: string | undefined;
  text?: string | undefined;
  /** Text that steps back. */
  muted?: string | undefined;
  /** The fill of a button. */
  primary?: string | undefined;
  /** The words on it. */
  primaryText?: string | undefined;
  /** Links. Default: `primary`. */
  link?: string | undefined;
  border?: string | undefined;
  /** The corners of the card, of buttons and pictures, in px. Default `12`. */
  radius?: number | undefined;
  /**
   * The families, the wanted one first. Most programs load no font, so end in one that every computer
   * has. Default: the one of the reader's system, else Arial.
   */
  font?: string | undefined;
}

/** Our default theme in hex. A mail can't read an app's variables. */
const light = {
  background: "#eef0f4",
  card: "#ffffff",
  text: "#0d111b",
  muted: "#555b66",
  primary: "#2351de",
  primaryText: "#fafcff",
  border: "#dbdee3",
};
const dark: typeof light = {
  background: "#090b0f",
  card: "#111419",
  text: "#f4f5f8",
  muted: "#a3a8b1",
  primary: "#6e9aff",
  primaryText: "#060b18",
  border: "#303339",
};

const FONT = "-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

type Colors = typeof light & { link: string };

/** Every colour of one mode in hex. What can't be read as one stays ours, and `renderEmail` says so. */
function colorsOf(theme: EmailTheme, base: typeof light, problems: string[]): Colors {
  const colors: Colors = { ...base, link: "" };
  for (const role of Object.keys(colors) as (keyof Colors)[]) {
    const wanted = theme[role];
    if (wanted === undefined) continue;
    const color = parseColor(wanted);
    if (color) colors[role] = formatColor(color);
    else {
      problems.push(
        `"${wanted}" for ${role} is no colour that a mail can hold. Write it out, such as "#2351de".`,
      );
    }
  }
  return { ...colors, link: colors.link || colors.primary };
}

const variableOf = (role: string) =>
  `--glowyx-email-${role.replace(/[A-Z]/g, (sign) => `-${sign.toLowerCase()}`)}`;

export interface EmailFrameOwnProps {
  /** What the mail is about: the document's title, which screen readers say first. */
  title: string;
  /** The line that a list of mails shows beside the subject. It isn't seen in the mail itself. */
  preview?: string | undefined;
  /** The language of the mail. Default `"en"`. */
  lang?: string | undefined;
  /** Which way its text runs. Default `"ltr"`. */
  dir?: "ltr" | "rtl" | undefined;
  /** `card` has a card on a ground, `plain` one ground for all. Default `"card"`. */
  variant?: "card" | "plain" | undefined;
  /** How wide it gets, in px. On a narrower screen it takes the room there is. Default `600`. */
  width?: number | undefined;
  /** Your colours, corners and font, for what should differ from ours. */
  theme?: EmailTheme | undefined;
  /**
   * What differs in programs that are dark. Your `primary`, `primaryText`, `link`, `radius` and `font`
   * are taken over from `theme` unless they stand here too.
   */
  dark?: EmailTheme | undefined;
  /**
   * `auto` is light, and dark where the reader's program is dark and heeds the mail's colours for that.
   * On a page it follows the page. `light` and `dark` stay as they are. Default `"auto"`.
   */
  mode?: "auto" | "light" | "dark" | undefined;
  /** What stands below the card, on the ground: an `EmailFoot`. */
  foot?: ReactNode | undefined;
  children?: ReactNode | undefined;
}

export type EmailFrameProps = EmailFrameOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof EmailFrameOwnProps>;

/**
 * The outer page of a mail. Put `EmailSection`s into it, and give the whole to `renderEmail`, which
 * writes what is sent. On a page it shows the mail as it will look.
 */
export function EmailFrame({
  title,
  preview,
  lang = "en",
  dir = "ltr",
  variant = "card",
  width = 600,
  theme = {},
  dark: night = {},
  mode = "auto",
  foot,
  style,
  children,
  ...props
}: EmailFrameProps): ReactElement {
  const { primary, primaryText, link, radius = 12, font = FONT } = theme;
  const problems: string[] = [];
  const byDay = colorsOf(theme, light, problems);
  const byNight = colorsOf({ primary, primaryText, link, ...night }, dark, problems);
  const variables: Record<string, string> = {
    "--glowyx-email-radius": `${(mode === "dark" ? night.radius : undefined) ?? radius}px`,
    "--glowyx-email-font": (mode === "dark" ? night.font : undefined) ?? font,
  };
  const choose = (day: string, dusk: string) =>
    mode === "light" || day === dusk
      ? day
      : mode === "dark"
        ? dusk
        : `var(--glowyx-if-light, ${day}) var(--glowyx-if-dark, ${dusk})`;
  for (const role of Object.keys(byDay) as (keyof Colors)[]) {
    variables[variableOf(role)] = choose(byDay[role], byNight[role]);
  }
  // For a picture that has another one for the dark: one of the two is there.
  variables["--glowyx-email-day"] = choose("inline-block", "none");
  variables["--glowyx-email-night"] = choose("none", "inline-block");

  const card = variant === "card";
  return (
    <div
      {...props}
      data-slot="email-frame"
      data-email-frame={mode === "auto" ? "both" : mode}
      data-email-title={title}
      data-email-problem={problems.join("\n") || undefined}
      lang={lang}
      dir={dir}
      style={
        {
          ...variables,
          backgroundColor: card ? emailColors.background : emailColors.card,
          ...style,
        } as CSSProperties
      }
    >
      {preview ? <EmailPreviewText>{preview}</EmailPreviewText> : null}
      <EmailTable
        data-slot="email-frame-ground"
        align="center"
        cell={{ padding: card ? "24px 12px" : "0" }}
      >
        <EmailTable
          data-slot="email-frame-card"
          data-email-outlook={`box:${width}`}
          style={{ maxWidth: `${width}px`, margin: "0 auto" }}
          cell={{
            ...emailText(16),
            backgroundColor: emailColors.card,
            textAlign: "start",
            ...(card && {
              border: `1px solid ${emailColors.border}`,
              borderRadius: emailRadius,
              overflow: "hidden",
            }),
          }}
        >
          {children}
        </EmailTable>
        {foot ? (
          <EmailTable
            data-slot="email-frame-foot"
            data-email-outlook={`box:${width}`}
            style={{ maxWidth: `${width}px`, margin: "0 auto" }}
            cell={{ textAlign: "start" }}
          >
            {foot}
          </EmailTable>
        ) : null}
      </EmailTable>
    </div>
  );
}

const space = {
  none: "0",
  sm: "12px 28px 0",
  md: "24px 28px 8px",
  lg: "40px 28px 24px",
} as const;

export interface EmailSectionOwnProps {
  /**
   * The space around what is in it. Each part brings 16px below itself, so the space at the bottom is
   * less by that. Default `"md"`.
   */
  padding?: "none" | "sm" | "md" | "lg" | undefined;
  /** `muted` stands on the colour of the ground, from edge to edge. Default `"default"`. */
  tone?: "default" | "muted" | undefined;
  /** Where its text and pictures stand. Default `"start"`. */
  align?: "start" | "center" | undefined;
  children?: ReactNode | undefined;
}

export type EmailSectionProps = EmailSectionOwnProps &
  Omit<ComponentPropsWithoutRef<"table">, keyof EmailSectionOwnProps>;

/** A band of the mail, from edge to edge. */
export function EmailSection({
  padding = "md",
  tone = "default",
  align = "start",
  children,
  ...props
}: EmailSectionProps): ReactElement {
  return (
    <EmailTable
      {...props}
      data-slot="email-section"
      align={align === "center" ? align : undefined}
      cell={{
        padding: space[padding],
        ...(tone === "muted" && { backgroundColor: emailColors.background }),
        textAlign: align,
      }}
    >
      {children}
    </EmailTable>
  );
}

export interface EmailPreviewTextProps {
  /** The line. About 90 letters are seen on a computer, and 40 on a phone. */
  children: string;
}

/** Signs without a width. A program that fills its line from the mail finds these and not the next words. */
const FILLER = "\u034f\u200c\u00a0";

/**
 * The line that a list of mails shows beside the subject. `EmailFrame` puts it in place for its
 * `preview`; by itself it has to be the first thing in the mail.
 */
export function EmailPreviewText({ children }: EmailPreviewTextProps): ReactElement {
  return (
    <div data-slot="email-preview-text" data-email-text="" style={{ display: "none" }}>
      {children}
      {FILLER.repeat(Math.max(0, 150 - children.length))}
    </div>
  );
}
