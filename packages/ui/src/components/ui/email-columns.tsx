import {
  Children,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  Fragment,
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

const shares = {
  halves: [1 / 2, 1 / 2],
  "third-rest": [1 / 3, 2 / 3],
  "rest-third": [2 / 3, 1 / 3],
  thirds: [1 / 3, 1 / 3, 1 / 3],
} as const;

export interface EmailColumnsOwnProps {
  /** How they share the width. Default `"halves"`. */
  widths?: keyof typeof shares | undefined;
  /** The space between them, in px. Default `16`. */
  gap?: number | undefined;
  /**
   * `start` puts the first one on top on a phone, `end` the last one, such as a picture that stands
   * behind its text on a wide screen. Default `"start"`.
   */
  first?: "start" | "end" | undefined;
  /** Where the lower ones stand beside a higher one. Default `"top"`. */
  align?: "top" | "middle" | undefined;
  /**
   * How much room they have together, in px. Default `542`: a frame of 600px, without its line and the
   * space at the sides of a section.
   */
  width?: number | undefined;
  /** Which way the mail runs. Needed only with `first="end"` in one that runs from right to left. */
  dir?: "ltr" | "rtl" | undefined;
  /** Two or three, each an `EmailColumn` or one part of a mail. */
  children: ReactNode;
}

export type EmailColumnsProps = EmailColumnsOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof EmailColumnsOwnProps>;

/**
 * Two or three columns that stand below each other where there is no room for them side by side. They
 * break as words do, so it needs no media query, which many mail programs leave out.
 */
export function EmailColumns({
  widths = "halves",
  gap = 16,
  first = "start",
  align = "top",
  width = 542,
  dir = "ltr",
  style,
  children,
  ...props
}: EmailColumnsProps): ReactElement {
  const parts = Children.toArray(children);
  const turned = first === "end";
  const room = width - gap * (shares[widths].length - 1);
  const columns = shares[widths].map((share, at) => ({
    part: parts[at],
    wide: Math.floor(room * share),
  }));
  const box: CSSProperties = { display: "inline-block", verticalAlign: align };
  return (
    <div
      {...props}
      data-slot="email-columns"
      data-email-outlook="row"
      data-email-problem={
        parts.length === columns.length
          ? undefined
          : `EmailColumns with widths="${widths}" has ${columns.length} columns, and ${parts.length} were given.`
      }
      // The words follow the order on a phone. On a wide screen the line runs the other way then.
      dir={turned ? (dir === "ltr" ? "rtl" : "ltr") : undefined}
      // Or the line that they stand in would be as high as a line of text.
      style={{ fontSize: "0", lineHeight: "0", textAlign: "start", ...style }}
    >
      {(turned ? columns.reverse() : columns).map(({ part, wide }, at) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a mail is drawn once, and nothing in it moves.
        <Fragment key={at}>
          {at ? (
            <span
              data-slot="email-columns-gap"
              data-email-outlook={`cell:${gap}`}
              style={{ ...box, width: `${gap}px` }}
            />
          ) : null}
          <div
            data-slot="email-columns-place"
            data-email-outlook={`cell:${wide}`}
            dir={turned ? dir : undefined}
            style={{
              ...box,
              ...emailText(16),
              width: "100%",
              maxWidth: `${wide}px`,
              textAlign: "start",
            }}
          >
            {part}
          </div>
        </Fragment>
      ))}
    </div>
  );
}

export interface EmailColumnOwnProps {
  /** `muted` stands on the colour of the ground, with corners. Default `"default"`. */
  tone?: "default" | "muted" | undefined;
  /** Where its text and pictures stand. Default `"start"`. */
  align?: "start" | "center" | undefined;
  /** The space below it, in px, also when the next one falls beneath. Default `16` if it is `muted`, else `0`. */
  space?: number | undefined;
  /** The parts of a mail that stand in it, below each other. */
  children?: ReactNode | undefined;
}

export type EmailColumnProps = EmailColumnOwnProps &
  Omit<ComponentPropsWithoutRef<"table">, keyof EmailColumnOwnProps>;

/** One of the columns, for more than one part of a mail. */
export function EmailColumn({
  tone = "default",
  align = "start",
  space = tone === "muted" ? EMAIL_SPACE : 0,
  children,
  ...props
}: EmailColumnProps): ReactElement {
  const column = (
    <EmailTable
      {...props}
      data-slot="email-column"
      align={align === "center" ? align : undefined}
      cell={{
        ...emailText(16),
        textAlign: align,
        ...(tone === "muted" && {
          // Each part brings 16px below itself.
          padding: "16px 16px 0",
          backgroundColor: emailColors.background,
          borderRadius: emailRadius,
        }),
      }}
    >
      {children}
    </EmailTable>
  );
  if (!space) return column;
  return (
    <EmailTable data-slot="email-column-space" cell={{ padding: `0 0 ${space}px` }}>
      {column}
    </EmailTable>
  );
}
