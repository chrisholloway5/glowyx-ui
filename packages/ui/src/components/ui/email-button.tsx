import {
  Children,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  EMAIL_SPACE,
  EmailTable,
  emailColors,
  emailRadius,
  emailText,
} from "../../lib/email-parts.js";
import { EmailLink, EmailText } from "./email-text.js";

type Align = "start" | "center" | "end";

export interface EmailButtonOwnProps {
  /** Where it leads: a whole address, with `https://` and your site. */
  href: string;
  /** Filled, with a line around it, or words alone. A mail has one that is filled. Default `"default"`. */
  variant?: "default" | "outline" | "plain" | undefined;
  /** 44 or 52px high. Default `"md"`. */
  size?: "md" | "lg" | undefined;
  /** As wide as its words, or as its section. Default `"auto"`. */
  width?: "auto" | "full" | undefined;
  /** Where it stands. Default: as the section around it. */
  align?: Align | undefined;
  /**
   * Writes the address beneath, to copy where a press does nothing: for a mail that somebody can't do
   * without, such as one that confirms an address. Default `false`.
   */
  fallback?: boolean | undefined;
  /** The words before that address. Default `"If the button does nothing, open this address:"`. */
  fallbackLabel?: ReactNode | undefined;
  /** The space below it, in px. Default `16`. */
  space?: number | undefined;
  /** What happens then: "See your order". */
  children: ReactNode;
}

export type EmailButtonProps = EmailButtonOwnProps &
  Omit<ComponentPropsWithoutRef<"a">, keyof EmailButtonOwnProps>;

const sizes = {
  md: { text: emailText(14, "inherit", 1.43), padding: "12px 24px" },
  lg: { text: emailText(16, "inherit"), padding: "14px 32px" },
} as const;

/** The words, the ground and the line of each. All have a line, so that they are equally large. */
const faces = {
  default: [emailColors.primaryText, emailColors.primary, emailColors.primary],
  outline: [emailColors.text, "transparent", emailColors.border],
  plain: [emailColors.link, "transparent", "transparent"],
} as const;

const alignOf = (align: Align | undefined) => (align === "center" ? align : undefined);

/**
 * A button of a mail: a link that fills a coloured cell, so that all of it can be pressed and no picture
 * is needed. A mail has no other states, so it has none.
 */
export function EmailButton({
  href,
  variant = "default",
  size = "md",
  width = "auto",
  align,
  fallback = false,
  fallbackLabel = "If the button does nothing, open this address:",
  space = EMAIL_SPACE,
  style,
  children,
  ...props
}: EmailButtonProps): ReactElement {
  const [color, ground, line] = faces[variant];
  const { text, padding } = sizes[size];
  const isFull = width === "full";
  const cell: CSSProperties & { msoPaddingAlt: string } = {
    padding: 0,
    backgroundColor: ground,
    border: `1px solid ${line}`,
    borderRadius: emailRadius,
    textAlign: "center",
    // Outlook on Windows knows no padding on a link. So there the cell has it.
    msoPaddingAlt: padding,
  };
  return (
    <>
      <EmailTable
        data-slot="email-button"
        align={alignOf(align)}
        cell={{ padding: `0 0 ${space}px`, ...(align && { textAlign: align }) }}
      >
        <EmailTable
          data-slot="email-button-face"
          width={isFull ? "100%" : undefined}
          align={alignOf(align)}
          // In the line, so that it stands where the text of its section does.
          style={{ display: isFull ? "table" : "inline-table", verticalAlign: "top" }}
          cell={cell}
        >
          <EmailLink
            {...props}
            href={href}
            plain
            style={{
              ...text,
              display: "block",
              padding,
              borderRadius: emailRadius,
              color,
              fontWeight: 500,
              // One word may be wider than a phone.
              overflowWrap: "break-word",
              wordBreak: "break-word",
              ...(variant === "plain" && { textDecoration: "underline" }),
              ...style,
            }}
          >
            {children}
          </EmailLink>
        </EmailTable>
      </EmailTable>
      {fallback ? (
        <EmailText size="sm" tone="muted" align={align} space={space} data-email-text="">
          {fallbackLabel} <EmailLink href={href}>{href}</EmailLink>
        </EmailText>
      ) : null}
    </>
  );
}

export interface EmailButtonRowOwnProps {
  /** Where they stand. Default: as the section around them. */
  align?: Align | undefined;
  /** Two `EmailButton`s, the more likely one first. */
  children: ReactNode;
}

export type EmailButtonRowProps = EmailButtonRowOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof EmailButtonRowOwnProps>;

/** Buttons beside each other, and below each other where they don't fit. */
export function EmailButtonRow({
  align,
  style,
  children,
  ...props
}: EmailButtonRowProps): ReactElement {
  const buttons = Children.toArray(children);
  return (
    <div
      {...props}
      data-slot="email-button-row"
      data-email-outlook="row"
      style={{ ...(align && { textAlign: align }), ...style }}
    >
      {buttons.map((button, at) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: a mail is drawn once, and nothing in it moves.
          key={at}
          data-slot="email-button-row-place"
          data-email-outlook="cell"
          style={{
            display: "inline-block",
            maxWidth: "100%",
            verticalAlign: "top",
            // On both sides in the middle, or a row of them would stand beside it.
            ...(align === "center"
              ? { margin: "0 4px" }
              : at < buttons.length - 1 && { marginInlineEnd: "8px" }),
          }}
        >
          {button}
        </div>
      ))}
    </div>
  );
}
