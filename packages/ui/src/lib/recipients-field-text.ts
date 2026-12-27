/** Somebody a mail goes to, or a group of them. */
export interface Recipient {
  address: string;
  name?: string | undefined;
  /** A picture. */
  src?: string | undefined;
  /** The people in it, which makes this a group. */
  members?: readonly Recipient[] | undefined;
  id?: string | undefined;
}

export type RecipientsLine = "to" | "cc" | "bcc";

export type Recipients = Record<RecipientsLine, Recipient[]>;

export interface RecipientsFieldLabels {
  /** The names of the three lines. Default `"To"`, `"Copy"` and `"Hidden copy"`. */
  to: string;
  cc: string;
  bcc: string;
  /** What a chip is called. Default `"Ana Silva, ana@example.com"`. */
  chip: (name: string | undefined, address: string) => string;
  /** Added to a chip that can't be read. Default `"not an address"`. */
  invalid: string;
  /** Added to a chip of somebody from outside. Default `"outside"`. */
  outside: string;
  /** Added to a group. Default `"group of 4"`. */
  group: (count: number) => string;
  /** The button of a chip. Default `"Remove Ana Silva"`. */
  remove: (name: string) => string;
  /** The items of a chip's menu. Default `"Edit"`, `"Move to Copy"`, `"Take the group apart"` and `"Remove"`. */
  edit: string;
  move: (line: string) => string;
  expand: string;
  removeItem: string;
  /** The button for the menu of a chip, said as its hint. Default `"Press F2 for more"`. */
  hint: string;
  /** Said after adding. Default `"Added 3 addresses"`, or `"Added 3 addresses, 1 isn't an address"`. */
  added: (count: number, wrong: number) => string;
  /** Said after removing. Default `"Ana Silva removed"`. */
  removed: (name: string) => string;
  /** Said after moving. Default `"Ana Silva moved to Copy"`. */
  moved: (name: string, line: string) => string;
  /** When somebody is there already. Default `"Ana Silva is in To already"`. */
  duplicate: (name: string, line: string) => string;
  /** When no further one fits. Default `"You can add 10 at most."`. */
  full: (max: number) => string;
  /** Below the lines. Default `"2 people outside example.com"`, or `"2 people outside"`. */
  outsiders: (count: number, domains: string | undefined) => string;
  /** The button for the chips that are folded away. Default `"and 34 more"`. */
  more: (count: number) => string;
}

const people = (count: number) => `${count} ${count === 1 ? "person" : "people"}`;

export const recipientsFieldLabels: RecipientsFieldLabels = {
  to: "To",
  cc: "Copy",
  bcc: "Hidden copy",
  chip: (name, address) => (name && address ? `${name}, ${address}` : name || address),
  invalid: "not an address",
  outside: "outside",
  group: (count) => `group of ${count}`,
  remove: (name) => `Remove ${name}`,
  edit: "Edit",
  move: (line) => `Move to ${line}`,
  expand: "Take the group apart",
  removeItem: "Remove",
  hint: "Press F2 for more",
  added: (count, wrong) =>
    `Added ${count} ${count === 1 ? "address" : "addresses"}${wrong > 0 ? `, ${wrong} ${wrong === 1 ? "isn't an address" : "aren't addresses"}` : ""}`,
  removed: (name) => `${name} removed`,
  moved: (name, line) => `${name} moved to ${line}`,
  duplicate: (name, line) => `${name} is in ${line} already`,
  full: (max) => `You can add ${max} at most.`,
  outsiders: (count, domains) => `${people(count)} outside${domains ? ` ${domains}` : ""}`,
  more: (count) => `and ${count} more`,
};

/** What stands between two addresses. Other scripts have commas of their own. */
const BETWEEN = /[,;،؛，；、\n\r]/;

/** The parts between commas, semicolons and line ends that stand in no quotes and no `<…>`. */
function split(text: string, isWhole = false): string[] {
  const parts: string[] = [];
  let part = "";
  let quoted = false;
  let angled = false;
  for (const sign of text) {
    if (sign === '"') quoted = !quoted;
    else if (!quoted && sign === "<") angled = true;
    else if (!quoted && sign === ">") angled = false;
    if (!quoted && !angled && BETWEEN.test(sign)) {
      parts.push(part);
      part = "";
    } else part += sign;
  }
  // A quote or `<` that nothing closes would take all that follows for one name.
  if (isWhole && (quoted || angled)) parts.push(...part.split(BETWEEN));
  else parts.push(part);
  return parts.map((one) => one.trim()).filter(Boolean);
}

/** Whether a text ends with a comma or its like, outside of quotes. */
export const isFinished = (text: string): boolean => {
  const { length } = split(text);
  return length > 0 && split(`${text}x`).length > length;
};

/** Whether a text reads as one finished address, or several, and not as a name. */
export const hasSeparator = (text: string): boolean => split(text).length > 1 || isFinished(text);

/**
 * Reads what was typed or pasted, such as `Ana Silva <ana@example.com>; ben@example.com`. What can't
 * be read is kept, as the address, so that it shows and can be put right.
 */
export function parseRecipients(text: string): Recipient[] {
  return split(text, true).flatMap((part) => {
    const angled = /^(.*?)<\s*([^<>\s][^<>]*)>$/.exec(part);
    if (angled) {
      const [, before = "", address = ""] = angled;
      const name = before
        .trim()
        .replace(/^"(.*)"$/, "$1")
        .trim();
      return [{ address: address.trim(), ...(name && { name }) }];
    }
    const words = part.split(/\s+/);
    // Several addresses with nothing but blanks between them.
    return words.every((word) => word.includes("@"))
      ? words.map((address) => ({ address }))
      : [{ address: part }];
  });
}

/** A recipient as it was typed, for putting it right. */
export const writeRecipient = ({ name, address }: Recipient): string => {
  if (!name) return address;
  return `${/[<>]/.test(name) || BETWEEN.test(name) ? `"${name}"` : name} <${address}>`;
};
