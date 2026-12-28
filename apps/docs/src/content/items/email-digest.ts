import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "email-digest",
  category: "app-templates",
  family: "mail",
  title: "Digest Email",
  description: "What happened in a week, the most needed first, short enough to read in a minute.",
  keywords: [
    "weekly summary",
    "daily summary",
    "activity email",
    "weekly report email",
    "notification digest",
    "roundup",
    "recap email",
  ],
  makeItYours: [
    {
      text: "Ask first whether there is anything to tell. An email that says nothing teaches people to leave the next one unread.",
      code: "if (isWorthSending(week)) {\n  const { html, text } = await renderEmail(<EmailDigest {...week} />);\n}",
    },
    {
      text: "Mark what can't go on without the reader with `waits`. It stands first, it is what a list of emails shows beside the subject, and it is the last to be left out. The first sentence counts it by itself.",
    },
    {
      text: "Five things are shown and the others counted. `limit` changes that, but a minute is soon over.",
    },
    {
      text: 'Give the same day as `from` and `to` for an email that comes daily, and say in `labels.less` what comes in its place: "Get it once a week instead".',
    },
    {
      text: "`lessHref` and `unsubscribe` have to work with one press and without a password. Both hold a sign of the reader, so give each email its own.",
    },
    {
      text: "`locale` writes the days and the figures. A server's own language isn't the reader's. The other words stand in `email-digest-data.ts`.",
    },
  ],
  accessibility:
    'The email has a title, a language and a heading for each part, so somebody can go from one to the next. Each thing is a link by its own name and never "read more". The days that come are a table with the day as the head of its row. In a page of yours give it `headingLevel={2}`.',
} as const satisfies Item;
