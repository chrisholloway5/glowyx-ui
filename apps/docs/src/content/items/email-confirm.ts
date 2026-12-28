import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "email-confirm",
  category: "app-templates",
  family: "mail",
  title: "Confirm Address Email",
  description:
    "Asks to confirm an address by button or code, and says what to do if it wasn't you.",
  keywords: [
    "verify email",
    "email verification",
    "confirmation email",
    "transactional email",
    "one-time code",
    "OTP email",
    "change of email address",
    "sign-up email",
  ],
  makeItYours: [
    {
      text: "Your server draws it and hands both versions to whatever sends your mails. Send the text too: some people read only that.",
      code: "const { html, text } = await renderEmail(<EmailConfirm href={link} code={code} minutes={20} />);",
    },
    {
      text: "`href={null}` leaves only the code, and `code={null}` only the button. The words around them follow. A code is the safer one for people who read the email on another device than the one they sign up on.",
    },
    {
      text: "The page behind the button has to ask once more, with a button of its own. Many mail programs open each link to check it, and would confirm the address by that alone.",
    },
    {
      text: "For a change of address give `change` both of them. Shorten the old one: a mistyped address would show it to a stranger. Tell the old address as well, in an email of its own.",
      code: '<EmailConfirm change={{ from: "mi…@lindgrove.example", to: "mira@harlow-post.example" }} />',
    },
    {
      text: "`site` is the host of the page that asks for the code. The text version ends in a line with both, which phones look for before they offer to fill a code in. Pass `null` if you don't want it.",
    },
    {
      text: "`brand`, `sender` and `links` stand in `email-confirm-data.ts`. Your colours go into `theme`, as for every Email Frame.",
    },
  ],
  accessibility:
    "The email has a title, a language and one heading, and its tables are only for placing. The code is read out sign by sign and copied without a space. The button is a link with the whole address beneath it, for whoever can't press it. In a page of yours give it `headingLevel={2}`.",
} as const satisfies Item;
