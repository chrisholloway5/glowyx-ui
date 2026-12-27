"use client";

import { useState } from "react";
import { site } from "@/content/site";
import { letterOf, type Mail, type MailKind } from "@/mails/letters";
import { LetterView } from "./letter";

const facts = {
  device: "Phone, Safari",
  place: "Quillet Yard",
  role: "Key holder",
  by: "Odile Varnham",
  sum: "£12.40",
  day: "18 June 2027",
  next: "12 June 2027",
  plan: "Estate",
  left: "7",
  note: "We kept a hook free for you.",
};

const kinds: readonly MailKind[] = [
  "confirm-account",
  "have-account",
  "sign-in-code",
  "new-sign-in",
  "new-password",
  "password-changed",
  "confirm-address",
  "address-changes",
  "address-changed",
  "second-step-on",
  "second-step-off",
  "recovery-codes",
  "recovery-code-used",
  "invitation",
  "payment-failed",
  "plan-changed",
  "account-closed",
];

/** One of each kind, with words of the sample in it, and with a link and a code that open nothing. */
const mails: readonly Mail[] = kinds.map((kind) => ({
  id: kind,
  at: 0,
  kind,
  to: `nell@${new URL(site.url).hostname}`,
  name: "Nell",
  facts: kind === "new-sign-in" ? { ...facts, place: "Bristol" } : facts,
  secret: kind === "sign-in-code" ? "000000" : "a-sample-opens-nothing",
}));

/** Every mail that the site speaks of. */
export function Letters() {
  const [shown, setShown] = useState<string>();
  return (
    <>
      <p className="noscript:block hidden">
        The mails need JavaScript. Switch it on and load the page again.
      </p>
      <div className="noscript:hidden grid gap-4 md:grid-cols-[18rem_1fr]">
        <ul className="flex flex-col border-border border-t max-md:max-h-60 max-md:overflow-y-auto">
          {mails.map((mail) => (
            <li key={mail.id} className="border-border border-b">
              <button
                type="button"
                aria-pressed={mail.id === shown}
                onClick={() => setShown(mail.id)}
                className="w-full px-2 py-2 text-start text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 aria-pressed:bg-muted aria-pressed:font-medium"
              >
                {letterOf(mail, "").subject}
              </button>
            </li>
          ))}
        </ul>
        {mails.map((mail) => mail.id === shown && <LetterView key={mail.id} mail={mail} />)}
        {shown === undefined && (
          <p className="grid min-h-60 place-items-center border border-border border-dashed p-6 text-muted-foreground">
            Choose a mail to read it here.
          </p>
        )}
      </div>
    </>
  );
}
