import type { ComponentPropsWithoutRef, CSSProperties, ReactElement, ReactNode } from "react";
import { EMAIL_SPACE, emailColors, emailRadius, emailText } from "../../lib/email-parts.js";
import { formatMoney, type MoneyAmount } from "../../lib/money.js";
import { EmailColumns } from "./email-columns.js";
import { EmailLink, EmailText } from "./email-text.js";

interface Money {
  /** An ISO 4217 code such as "EUR". */
  currency: string;
  /** The language of the prices. Default: that of the server, so give the one of the mail. */
  locale?: Intl.LocalesArgument | undefined;
}

type TableProps = Omit<ComponentPropsWithoutRef<"table">, "children">;

const breaks: CSSProperties = { overflowWrap: "break-word", wordBreak: "break-word" };
/**
 * A label is broken only where a word of it is longer than about half a phone. The others would be too, letter
 * by letter, where a long sum stands behind them.
 */
const labelBreaks = (label: string) => (/\S{21}/.test(label) ? breaks : undefined);
const line = `1px solid ${emailColors.border}`;
/** In one line, however narrow the phone is. */
const end: CSSProperties = { textAlign: "end", whiteSpace: "nowrap" };

/** A table with things in it, unlike those that only place something. */
function Rows({ style, children, ...props }: ComponentPropsWithoutRef<"table">): ReactElement {
  return (
    <table
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      border={0}
      {...props}
      style={{ borderCollapse: "separate", borderSpacing: 0, ...style }}
    >
      {children}
    </table>
  );
}

/** The space below a table: Outlook knows no margin on one. */
const below = (space: number, columns: number) => (
  <tr>
    <td
      colSpan={columns}
      style={{ height: `${space}px`, padding: 0, fontSize: "1px", lineHeight: "1px" }}
    />
  </tr>
);

export interface EmailLine {
  name: string;
  /** What it is more exactly: "Size M, moss". */
  detail?: string | undefined;
  /** The whole address of a square picture, with `https://`. */
  image?: string | undefined;
  /** How many of it. Default `1`. */
  quantity?: number | undefined;
  /** What all of them cost together. */
  total: MoneyAmount;
  /** The whole address of its page. */
  href?: string | undefined;
}

export interface EmailLinesLabels {
  /** The headings of the columns, for whoever has the mail read out. Default "Item" and "Total". */
  item: string;
  total: string;
  /** How many. Default "× 2". */
  count: (quantity: number) => string;
  /** For those that aren't shown. Default "and 4 more". */
  more: (count: number) => string;
}

const english: EmailLinesLabels = {
  item: "Item",
  total: "Total",
  count: (quantity) => `× ${quantity}`,
  more: (count) => `and ${count} more`,
};

export interface EmailLinesOwnProps extends Money {
  items: readonly EmailLine[];
  /** How many are shown. The others are counted. Default `10`. */
  limit?: number | undefined;
  /** Where all of them are, such as the page of the order. */
  moreHref?: string | undefined;
  /** The space below them, in px. Default `0`: the sums follow. */
  space?: number | undefined;
  /** The words, for another language. */
  labels?: Partial<EmailLinesLabels> | undefined;
}

export type EmailLinesProps = EmailLinesOwnProps & Omit<TableProps, keyof EmailLinesOwnProps>;

/** How large a picture is, in px, and the space behind it. */
const PICTURE = 48;
const BESIDE = 12;

/** For readers only. A mail program that hides it from the eye with `display: none` hides it from them, too. */
const unseen: CSSProperties = {
  padding: 0,
  height: "1px",
  overflow: "hidden",
  color: emailColors.card,
  fontSize: "1px",
  lineHeight: "1px",
  fontWeight: 400,
};

/** What was bought: a row for each thing, with its picture, how many and what they cost. */
export function EmailLines({
  items,
  currency,
  locale,
  limit = 10,
  moreHref,
  space = 0,
  labels,
  ...props
}: EmailLinesProps): ReactElement | null {
  if (!items.length) return null;
  const words = { ...english, ...labels };
  // One more takes no more room than the line that counts it.
  const shown = items.length === limit + 1 ? items : items.slice(0, limit);
  const rest = items.length - shown.length;
  const hasPictures = shown.some(({ image }) => image);
  const columns = hasPictures ? 3 : 2;
  const more = words.more(rest);
  return (
    <Rows {...props} data-slot="email-lines">
      <thead data-slot="email-lines-head" data-email-text="">
        <tr>
          <th scope="col" colSpan={columns - 1} style={{ ...unseen, textAlign: "start" }}>
            {words.item}
          </th>
          <th scope="col" style={{ ...unseen, textAlign: "end" }}>
            {words.total}
          </th>
        </tr>
      </thead>
      <tbody>
        {shown.map(({ name, detail, image, quantity = 1, total, href }, at) => {
          const cell: CSSProperties = {
            ...emailText(14, emailColors.text, 1.43),
            padding: "12px 0",
            verticalAlign: "top",
            ...(at > 0 && { borderTop: line }),
          };
          return (
            <tr
              // biome-ignore lint/suspicious/noArrayIndexKey: a mail is drawn once, and nothing in it moves.
              key={at}
              data-slot="email-lines-item"
            >
              {hasPictures ? (
                <td
                  width={PICTURE}
                  // Its name stands beside it.
                  data-email-text=""
                  style={{ ...cell, width: `${PICTURE}px` }}
                >
                  {image ? (
                    <img
                      data-slot="email-lines-picture"
                      src={image}
                      alt=""
                      width={PICTURE}
                      height={PICTURE}
                      style={{
                        display: "block",
                        width: `${PICTURE}px`,
                        height: `${PICTURE}px`,
                        border: 0,
                        borderRadius: emailRadius,
                        backgroundColor: emailColors.background,
                      }}
                    />
                  ) : null}
                </td>
              ) : null}
              <td
                style={{
                  ...cell,
                  ...breaks,
                  ...(hasPictures && { paddingInlineStart: `${BESIDE}px` }),
                }}
              >
                <span data-slot="email-lines-name" style={{ fontWeight: 500 }}>
                  {href ? (
                    <EmailLink href={href} style={{ color: emailColors.text }}>
                      {name}
                    </EmailLink>
                  ) : (
                    name
                  )}
                </span>{" "}
                <span
                  data-slot="email-lines-count"
                  style={{ color: emailColors.muted, whiteSpace: "nowrap" }}
                >
                  {words.count(quantity).replace(/ /g, "\u00a0")}
                </span>
                {detail ? (
                  <>
                    <br />
                    <span data-slot="email-lines-detail" style={{ color: emailColors.muted }}>
                      {detail}
                    </span>
                  </>
                ) : null}
              </td>
              <td style={{ ...cell, ...end, paddingInlineStart: "12px" }} suppressHydrationWarning>
                {formatMoney(total, { currency, locale }).replace(/ /g, "\u00a0")}
              </td>
            </tr>
          );
        })}
        {rest ? (
          <tr data-slot="email-lines-more">
            <td
              colSpan={columns}
              style={{
                ...emailText(14, emailColors.muted, 1.43),
                padding: "12px 0",
                borderTop: line,
              }}
            >
              {moreHref ? <EmailLink href={moreHref}>{more}</EmailLink> : more}
            </td>
          </tr>
        ) : null}
        {space ? below(space, columns) : null}
      </tbody>
    </Rows>
  );
}

export interface EmailTotal {
  /** "Goods", "Delivery", "Total". */
  label: string;
  /** What it comes to. */
  amount?: MoneyAmount | undefined;
  /** Words in place of an amount: "Free". */
  text?: string | undefined;
  /** For the one that counts. */
  strong?: boolean | undefined;
}

export interface EmailTotalsOwnProps extends Money {
  rows: readonly EmailTotal[];
  /** The space below them, in px. Default `16`. */
  space?: number | undefined;
}

export type EmailTotalsProps = EmailTotalsOwnProps & Omit<TableProps, keyof EmailTotalsOwnProps>;

/** The sums under the lines. It writes what you give it, and adds nothing up. */
export function EmailTotals({
  rows,
  currency,
  locale,
  space = EMAIL_SPACE,
  ...props
}: EmailTotalsProps): ReactElement | null {
  if (!rows.length) return null;
  return (
    <Rows {...props} data-slot="email-totals">
      <tbody>
        {rows.map(({ label, amount, text, strong = false }, at) => {
          const isLast = at === rows.length - 1;
          const cell: CSSProperties = {
            ...emailText(strong ? 16 : 14, strong ? emailColors.text : emailColors.muted, 1.43),
            fontWeight: strong ? 600 : 400,
            padding: `${at && !strong ? 4 : 12}px 0 ${isLast ? 12 : 4}px`,
            verticalAlign: "top",
            ...((!at || strong) && { borderTop: line }),
          };
          return (
            <tr
              // biome-ignore lint/suspicious/noArrayIndexKey: as above.
              key={at}
              data-slot="email-totals-row"
            >
              <th scope="row" style={{ ...cell, ...labelBreaks(label), textAlign: "start" }}>
                {label}
              </th>
              <td
                style={{
                  ...cell,
                  ...end,
                  // Words may be many.
                  ...(text !== undefined && { ...breaks, whiteSpace: "normal" }),
                  color: emailColors.text,
                  paddingInlineStart: "16px",
                }}
                suppressHydrationWarning
              >
                {text ?? formatMoney(amount ?? "", { currency, locale }).replace(/ /g, "\u00a0")}
              </td>
            </tr>
          );
        })}
        {space ? below(space, 2) : null}
      </tbody>
    </Rows>
  );
}

export interface EmailFact {
  /** "Order number". */
  label: string;
  /** "2041", or a link. */
  value: ReactNode;
}

export interface EmailFactsOwnProps {
  facts: readonly EmailFact[];
  /**
   * One: a row for each, the label in front. Two: the label above, and two beside each other where there
   * is room. Default `1`.
   */
  columns?: 1 | 2 | undefined;
  /** How much room there is for two, in px, as for Email Columns. Default `542`. */
  width?: number | undefined;
  /** The space below them, in px. Default `16`. */
  space?: number | undefined;
}

export type EmailFactsProps = EmailFactsOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof EmailFactsOwnProps | "children">;

/** A few short facts: the number of an order, its day, where it goes. */
export function EmailFacts({
  facts,
  columns = 1,
  width,
  space = EMAIL_SPACE,
  ...props
}: EmailFactsProps): ReactElement | null {
  if (!facts.length) return null;
  if (columns === 2) {
    const pairs = Array.from({ length: Math.ceil(facts.length / 2) }, (_, at) =>
      facts.slice(at * 2, at * 2 + 2),
    );
    return (
      <div {...props} data-slot="email-facts">
        {pairs.map((pair, row) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: as above.
          <EmailColumns key={row} width={width}>
            {[0, 1].map((at) => {
              const fact = pair[at];
              return fact ? (
                <EmailText key={at} size="sm" space={row < pairs.length - 1 ? 12 : space}>
                  <span
                    data-slot="email-facts-label"
                    suppressHydrationWarning
                    style={{ color: emailColors.muted }}
                  >
                    {fact.label}
                  </span>
                  <br />
                  {fact.value}
                </EmailText>
              ) : (
                <span key={at} />
              );
            })}
          </EmailColumns>
        ))}
      </div>
    );
  }
  const cell: CSSProperties = {
    ...emailText(14, emailColors.text, 1.43),
    padding: "4px 0",
    textAlign: "start",
    verticalAlign: "top",
  };
  return (
    <div {...props} data-slot="email-facts">
      <Rows data-slot="email-facts-table">
        <tbody>
          {facts.map(({ label, value }, at) => (
            <tr
              // biome-ignore lint/suspicious/noArrayIndexKey: as above.
              key={at}
              data-slot="email-facts-fact"
            >
              <th
                scope="row"
                // It may be a day, which a server and a browser of another age write differently.
                suppressHydrationWarning
                style={{
                  ...cell,
                  ...labelBreaks(label),
                  width: "35%",
                  color: emailColors.muted,
                  fontWeight: 400,
                }}
              >
                {label}
              </th>
              <td style={{ ...cell, ...breaks, paddingInlineStart: "16px" }}>{value}</td>
            </tr>
          ))}
          {space ? below(space, 2) : null}
        </tbody>
      </Rows>
    </div>
  );
}
