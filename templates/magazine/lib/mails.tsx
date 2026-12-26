import { type RenderedEmail, renderEmail } from "glowyx-ui";
import type { ReactElement } from "react";
import { ConfirmMail, LetterMail } from "@/components/mails";
import { letters } from "./letters";

/** Stands at the end of the links that know who has the mail. Your server puts the reader's own sign in its place. */
export const SIGN = "SIGN";

/** Whatever a mail program would show wrongly stops here, and not at the reader. */
async function sound(mail: ReactElement): Promise<RenderedEmail> {
  const sent = await renderEmail(mail);
  if (sent.problems.length > 0) throw new Error(sent.problems.join("\n"));
  return sent;
}

/** The mail that asks whether an address is right, for the letters with these ids. Send its `html` and its `text`. */
export const confirmMail = (chosen: readonly string[], sign = SIGN) =>
  sound(<ConfirmMail letters={chosen} sign={sign} />);

/** A letter that has gone out, or goes out today. `null` for a number that isn't there. */
export async function letterMail(number: number, sign = SIGN): Promise<RenderedEmail | null> {
  const letter = letters().find((each) => each.number === number);
  return letter ? sound(<LetterMail letter={letter} sign={sign} />) : null;
}
