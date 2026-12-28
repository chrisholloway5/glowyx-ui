import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "newsletter-preview",
  category: "website-templates",
  family: "newsletter",
  title: "Newsletter: See the Last One",
  description: "The email field beside the last letter itself, with earlier ones to read below.",
  keywords: ["newsletter preview", "sample issue", "email signup", "past issues", "archive"],
  makeItYours: [
    {
      text: "Give `latest` the first paragraphs of the letter as text, and a picture if it has one. The sheet shows as much as fits, and its one link leads to all of it.",
    },
    {
      text: "Before the first letter has gone out, pass `null` for `latest` and the day in `first`. The section then says when it comes.",
      code: '<NewsletterPreview title="The first one comes in October" description={null} latest={null} earlier={[]} first="2026-10-04" />',
    },
    {
      text: "`earlier` takes the ones before it, the newest first. Four are enough: the others belong in an archive.",
    },
    {
      text: "The form is a sample and sends nothing. Put your own request into `subscribe` in `newsletter-preview-sample.ts`, then take `sample` out of the labels.",
    },
  ],
  accessibility:
    "The sheet is an article with the letter's subject as its heading and one link, so nothing in the part that fades out can take the focus. It is text and no picture of an email: it can be read out, enlarged and translated. The sheet underneath is decoration.",
} as const satisfies Item;
