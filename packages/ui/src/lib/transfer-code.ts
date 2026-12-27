import { type MoneyAmount, sumMoney } from "./money.js";

export interface TransferCodeOptions {
  /** Who gets the money, as the bank knows them. At most 70 letters. */
  name: string;
  /** With or without spaces. */
  iban: string;
  /** Banks inside Europe find each other without it. */
  bic?: string | undefined;
  /** Euros, from 0.01 on: `64.9` or `"64.90"`. Without it, the payer types the sum. */
  amount?: MoneyAmount | undefined;
  /** A structured reference, such as `"RF18539007547034"`. At most 35 letters, and only without `text`. */
  reference?: string | undefined;
  /** Free words by which you find the payment. At most 140 letters, and only without `reference`. */
  text?: string | undefined;
}

/** The rest of the text as one number, letters as 10 to 35, divided by 97: 1 when its check digits fit. */
function fits(text: string): boolean {
  let rest = 0;
  for (const letter of text.slice(4) + text.slice(0, 4)) {
    const value = Number.parseInt(letter, 36);
    rest = (rest * (value > 9 ? 100 : 10) + value) % 97;
  }
  return rest === 1;
}

const bare = (text: string) => text.replace(/\s/g, "").toUpperCase();

const isIban = (text: string) => /^[A-Z]{2}\d{2}[A-Z\d]{11,30}$/.test(text) && fits(text);

/** Whether it is a creditor reference of ISO 11649, which a bank checks: `"RF18 5390 0754 7034"`. */
export const isCreditorReference = (text: string) =>
  /^RF\d{2}[A-Z\d]{1,21}$/.test(bare(text)) && fits(bare(text));

/**
 * The text of the QR code with which the banking apps of Europe fill in a transfer in euros (EPC069-12,
 * version 002). Draw it at level M. It throws with the reason when the rules don't allow what it got: a
 * code that is wrong sends money to somebody else, or nowhere.
 */
export function transferCode(transfer: TransferCodeOptions): string {
  const { amount, reference = "", text = "" } = transfer;
  const fail = (reason: string): never => {
    throw new RangeError(`transferCode: ${reason}`);
  };
  const line = (what: string, value: string, most: number): string => {
    const trimmed = value.trim();
    // One more line would push all that follows into the wrong place.
    if (/[\r\n\u2028\u2029]/.test(trimmed)) fail(`the ${what} has a line break in it.`);
    const length = [...trimmed].length;
    if (length > most) fail(`the ${what} has ${length} letters, and at most ${most} are allowed.`);
    return trimmed;
  };

  const name = line("name", transfer.name, 70) || fail("the name is missing.");
  const iban = bare(transfer.iban);
  if (!isIban(iban))
    fail(`"${transfer.iban}" isn't an IBAN: its check digits or its length are wrong.`);
  const bic = bare(transfer.bic ?? "");
  if (bic && !/^[A-Z\d]{4}[A-Z]{2}[A-Z\d]{2}([A-Z\d]{3})?$/.test(bic)) {
    fail(`"${transfer.bic}" isn't a BIC, which has 8 or 11 letters.`);
  }
  const structured = line("reference", reference, 35);
  const free = line("text", text, 140);
  if (structured && free) fail("it takes a reference or a text, not both.");

  let sum = "";
  if (amount !== undefined) {
    const exact = sumMoney([amount], "EUR");
    if (exact.startsWith("-") || exact === "0.00" || exact.length > 12) {
      fail(`the amount has to be from 0.01 to 999999999.99, not ${amount}.`);
    }
    sum = `EUR${exact}`;
  }

  // The empty line is the purpose, a code that only few banks look at.
  const code = ["BCD", "002", "1", "SCT", bic, name, iban, sum, "", structured, free]
    .join("\n")
    .trimEnd();
  const bytes = new TextEncoder().encode(code).length;
  if (bytes > 331) fail(`it is ${bytes} bytes long, and at most 331 are allowed.`);
  return code;
}
