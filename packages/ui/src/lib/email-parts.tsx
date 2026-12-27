/**
 * What the parts of a mail share. A mail program knows no classes and no variables, so each part writes
 * its styles on the element. The colours stand there as variables that Email Frame sets, so that a mail on
 * a page follows its mode, and `renderEmail` puts the plain values in their place.
 * Without hooks and without a context: a server that sends mails has neither.
 */
import type { ComponentPropsWithoutRef, CSSProperties, ReactElement, ReactNode } from "react";

/** The colours of the mail around a part, by what they are for. */
export const emailColors = {
  background: "var(--glowyx-email-background)",
  card: "var(--glowyx-email-card)",
  text: "var(--glowyx-email-text)",
  muted: "var(--glowyx-email-muted)",
  primary: "var(--glowyx-email-primary)",
  primaryText: "var(--glowyx-email-primary-text)",
  link: "var(--glowyx-email-link)",
  border: "var(--glowyx-email-border)",
} as const;

export const emailFont = "var(--glowyx-email-font)";
export const emailRadius = "var(--glowyx-email-radius)";

/** The space below a part, in px, when it isn't told another. */
export const EMAIL_SPACE = 16;

/** Every text says all of it, since many programs let nothing through a table. */
export const emailText = (
  size: number,
  color: string = emailColors.text,
  lineHeight = 1.5,
): CSSProperties => ({
  color,
  fontFamily: emailFont,
  fontSize: `${size}px`,
  // In px: Outlook reads a bare number differently.
  lineHeight: `${Math.round(size * lineHeight)}px`,
});

export interface EmailTableProps extends Omit<ComponentPropsWithoutRef<"table">, "children"> {
  "data-slot": string;
  /** The styles of its one cell. The space inside belongs here: Outlook knows padding on cells only. */
  cell?: CSSProperties | undefined;
  align?: "center" | undefined;
  children?: ReactNode | undefined;
}

/** A table of one cell: the box that every mail program knows. */
export function EmailTable({
  cell,
  align,
  style,
  children,
  ...props
}: EmailTableProps): ReactElement {
  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      border={0}
      {...props}
      style={{ borderCollapse: "separate", borderSpacing: 0, ...style }}
    >
      <tbody>
        <tr>
          <td align={align} style={{ padding: 0, ...cell }}>
            {children}
          </td>
        </tr>
      </tbody>
    </table>
  );
}
