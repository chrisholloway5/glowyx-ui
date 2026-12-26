import { type ComponentPropsWithoutRef, Fragment, type ReactElement, type ReactNode } from "react";
import {
  EMAIL_SPACE,
  EmailTable,
  emailColors,
  emailRadius,
  emailText,
} from "../../lib/email-parts.js";
import { EmailText } from "./email-text.js";

export interface EmailCodeLabels {
  /** How long it holds. Default "It holds for 10 minutes." */
  minutes: (minutes: number) => string;
}

const english: EmailCodeLabels = {
  minutes: (minutes) => `It holds for ${minutes === 1 ? "1 minute" : `${minutes} minutes`}.`,
};

export interface EmailCodeOwnProps {
  /** The code, in one piece: "481920". */
  code: string;
  /** What it is, above it. Default `"Your code"`. */
  label?: string | undefined;
  /** How long it holds. */
  minutes?: number | undefined;
  /** A last word below it: "We never ask you for it." */
  note?: ReactNode | undefined;
  /**
   * The host of the page that asks for it: "tern.example". The text version has a line with both then,
   * `@tern.example #481920`, in the form that phones look for in messages.
   */
  site?: string | undefined;
  /** After how many signs there is a little more room. Default `3` for six signs, and `4` for eight. */
  groups?: number | undefined;
  /** How large it is, 28 or 36px. Default `"md"`. */
  size?: "md" | "lg" | undefined;
  /**
   * Whether a list of mails may show it, as on a phone that is locked. A frame with a `preview` shows that
   * in any case. Default `"hidden"`.
   */
  preview?: "hidden" | "shown" | undefined;
  /** The space below it, in px. Default `16`. */
  space?: number | undefined;
  /** The words, for another language. */
  labels?: Partial<EmailCodeLabels> | undefined;
}

export type EmailCodeProps = EmailCodeOwnProps &
  Omit<ComponentPropsWithoutRef<"table">, keyof EmailCodeOwnProps | "children" | "align">;

const sizes = { md: { text: 28, apart: 4 }, lg: { text: 36, apart: 6 } } as const;
const MONO = "Consolas, Menlo, 'Courier New', monospace";

/** Signs without a width: a list of mails that shows the first words of a mail finds these, and no code. */
const FILLER = "\u034f\u200c\u00a0".repeat(150);

/** A code to type in or to copy. It looks spaced and is written in one piece, so a copy of it has no spaces. */
export function EmailCode({
  code,
  label = "Your code",
  minutes,
  note,
  site,
  groups = code.length === 6 ? 3 : code.length === 8 ? 4 : 0,
  size = "md",
  preview = "hidden",
  space = EMAIL_SPACE,
  labels,
  ...props
}: EmailCodeProps): ReactElement {
  const { text, apart } = sizes[size];
  const signs = Array.from(code);
  const pieces =
    groups > 0
      ? Array.from({ length: Math.ceil(signs.length / groups) }, (_, at) =>
          signs.slice(at * groups, (at + 1) * groups).join(""),
        )
      : [code];
  const holds = minutes === undefined ? "" : { ...english, ...labels }.minutes(minutes);
  return (
    <EmailTable {...props} data-slot="email-code" cell={{ padding: `0 0 ${space}px` }}>
      <EmailTable
        data-slot="email-code-ground"
        align="center"
        data-email-problem={
          /\s/.test(code)
            ? `The code "${code}" has a space in it, which people would copy. Give it in one piece.`
            : undefined
        }
        cell={{
          padding: "20px 12px 4px",
          backgroundColor: emailColors.background,
          borderRadius: emailRadius,
          textAlign: "center",
        }}
      >
        <EmailText size="sm" tone="muted" space={8}>
          {label}
        </EmailText>
        {preview === "hidden" ? (
          <div data-slot="email-code-filler" data-email-text="" style={{ display: "none" }}>
            {FILLER}
          </div>
        ) : null}
        <p
          data-slot="email-code-signs"
          dir="ltr"
          style={{
            ...emailText(text, emailColors.text, 1.3),
            fontFamily: MONO,
            fontWeight: 600,
            letterSpacing: `${apart}px`,
            // The last sign has its space behind it, too. This keeps the code in the middle.
            textIndent: `${apart}px`,
            margin: "0 0 12px",
            overflowWrap: "break-word",
            wordBreak: "break-word",
          }}
        >
          {/* Read out as a number, nobody could follow it. */}
          {/* biome-ignore lint/a11y/useSemanticElements: it is no group of fields */}
          <span data-slot="email-code-piece" role="group" aria-label={signs.join(" ")}>
            {pieces.map((piece, at) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a mail is drawn once, and nothing in it moves.
              <Fragment key={at}>
                {/* Where a phone is too narrow the line ends here, and a copy has nothing of it. */}
                {at ? <wbr /> : null}
                <span
                  data-slot="email-code-group"
                  style={{
                    ...(at < pieces.length - 1 && { marginInlineEnd: `${apart * 2}px` }),
                    // Up to six signs fit into any phone.
                    ...(pieces.length > 1 && groups <= 6 && { whiteSpace: "nowrap" }),
                  }}
                >
                  {piece}
                </span>
              </Fragment>
            ))}
          </span>
        </p>
        {holds || note ? (
          <EmailText size="sm" tone="muted">
            {holds}
            {holds && note ? <br /> : null}
            {note}
          </EmailText>
        ) : null}
        {site ? (
          <div
            data-slot="email-code-site"
            data-email-text={`@${site} #${code}`}
            style={{ display: "none" }}
          />
        ) : null}
      </EmailTable>
    </EmailTable>
  );
}
