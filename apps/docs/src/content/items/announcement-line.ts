import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "announcement-line",
  category: "website-templates",
  family: "announcements",
  title: "Announcement Line",
  description: "One sentence and one link above the site's header, which can be closed for good.",
  keywords: [
    "announcement bar",
    "top bar",
    "promo bar",
    "notice",
    "sale banner",
    "news line",
    "dismissible banner",
  ],
  stage: true,
  makeItYours: [
    {
      text: "The message stands in `announcement-line-data.tsx`. `short` says the same in fewer words on a phone, where the line should take two rows at most. Without `link` it is a sentence alone.",
    },
    {
      text: "Give each new message an `id` of its own. Whoever closed the last one then sees the new one, and whoever closed this one never sees it again.",
      code: '<AnnouncementLine message={{ id: "holidays-2026", text: "Parcels leave again on 4 January." }} />',
    },
    {
      text: "Put it before your header, outside of it. It scrolls away with the page, so a header that sticks to the top does so on its own.",
      code: '<AnnouncementLine />\n<SiteHeaderShop />\n<main id="main">…</main>',
    },
    {
      text: "`closable={false}` is for what everybody has to know, such as a delay of all parcels. It takes the button away and shows to those who closed it before, too.",
    },
    {
      text: '`tone` and `variant` are those of Banner: `tone="default"` is the quiet one in the colour of the text, `variant="soft"` a tint.',
      code: '<AnnouncementLine tone="default" />',
    },
    {
      text: "A small script in the line looks up whether it was closed, before the page is painted, and notes it on `html`. In Next.js that element needs `suppressHydrationWarning`, or React warns while you develop. If your site has a Content Security Policy, pass its `nonce`.",
      code: '<html lang="en" suppressHydrationWarning>',
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes to the link and then to the button that closes the line." },
    {
      keys: "Enter or Space on the button",
      action: "Closes the line, and the focus goes to the first link of the header below.",
    },
  ],
  accessibility:
    "A region named Announcement, before the header. It is part of the page from the start, so it isn't read out by itself: a screen reader comes to it first. Without scripts it is there without the button. It isn't printed.",
  motion:
    "When it is closed it folds in 150 ms and the page moves up with it. With reduced motion it is gone at once. When it was closed at an earlier visit nothing moves.",
} as const satisfies Item;
