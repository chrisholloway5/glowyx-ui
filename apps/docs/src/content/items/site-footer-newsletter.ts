import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-footer-newsletter",
  category: "website-templates",
  family: "site-footers",
  title: "Footer with Newsletter",
  description:
    "Links beside a field for the newsletter, with what people get, how often, and a letter to look at first.",
  keywords: [
    "newsletter footer",
    "subscribe form",
    "email signup",
    "mailing list",
    "page footer",
    "magazine",
  ],
  makeItYours: [
    {
      text: "Say in the title what comes and how often. The words, the groups and the legal links stand in `site-footer-newsletter-data.tsx`.",
    },
    {
      text: "Your request goes into `subscribe` in `site-footer-newsletter-form.tsx`. Return nothing when all is done, `{ confirm: true }` when a link in an email has to be pressed first, or `{ error }` with a sentence. Until then nothing is sent, and the answer says so.",
    },
    {
      text: "`action` is where the browser posts the address when the script isn't there.",
      code: '<SiteFooterNewsletter action="/letter" />',
    },
    {
      text: "`last` leads to a letter that is out already, so that people see what they agree to. Without one pass `last={null}`.",
    },
  ],
  keyboard: [
    { keys: "Enter in the field", action: "Sends the address." },
    {
      keys: "Tab",
      action: "Goes through the field and its button, and then through the links group by group.",
    },
  ],
  accessibility:
    "The field has a label that is always in view. What is wrong stands right below it and is read out. The answer takes the form's place in the same height, so the page's end doesn't move, and it gets the focus, as the button that had it is gone. No box is ticked beforehand, because there is none: pressing the button is the consent, and the sentence below says to what.",
  motion: "None.",
} as const satisfies Item;
