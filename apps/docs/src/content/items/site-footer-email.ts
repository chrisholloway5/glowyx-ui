import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-footer-email",
  category: "website-templates",
  family: "site-footers-special",
  title: "Footer with Email Address",
  description: "The end of a page as one address, as large as it fits, to write to or to copy.",
  keywords: [
    "footer",
    "contact footer",
    "email footer",
    "portfolio footer",
    "big email",
    "mailto",
    "freelancer",
  ],
  makeItYours: [
    {
      text: "The address stands once, as `email`, in `site-footer-email-data.tsx`. The link, the size and the button follow. An address of up to 40 letters fits a phone; a longer one takes two lines.",
    },
    {
      text: "`availability` says whether you take work, and `place` shows the time where you are. Its `timeZone` is a name such as Europe/Lisbon. Either can be `null`.",
    },
    {
      text: "`tone` puts it on a dark ground in both modes:",
      code: '<SiteFooterEmail tone="inverse" email="hello@your-name.example" />',
    },
    {
      text: "For a firm with opening hours and a map, or with many pages to list, take Site Footer with Columns.",
    },
  ],
  accessibility:
    "The address is text and a link whose name is the address, so it can be read aloud, selected and copied without a space in it. The button says when it was copied, and when the browser refused. The clock is empty until the page has started, and keeps its place meanwhile.",
} as const satisfies Item;
