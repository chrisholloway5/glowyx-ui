import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "not-found-page",
  category: "website-templates",
  family: "error-pages",
  title: "Page Not Found",
  description: "Says the address leads nowhere, guesses what was meant and offers a search.",
  keywords: ["404", "not found", "error page", "broken link", "missing page", "did you mean"],
  makeItYours: [
    {
      text: "The address in the sample is made up. Set `address` to `undefined` in `not-found-page-data.tsx`, and the page takes the one in the window.",
    },
    {
      text: "In Next.js the page is `app/not-found.tsx`. A static export writes it as `404.html`, which most hosts send for each address that has no file:",
      code: 'import { NotFoundPage } from "@/components/not-found-page/not-found-page";\n\nexport const metadata = { title: "Page not found" };\n\nexport default function NotFound() {\n  return <NotFoundPage />;\n}',
    },
    {
      text: "Let your host send it with the status 404. One that sends 200, or leads people to the start page, hides broken links from search engines and from you.",
    },
    {
      text: "`pages` is what a mistyped address is compared with: give it the list that your sitemap is made of, with whole addresses or with paths. The guess is made in the browser, without a request. Where no page is surely meant, or more than three are equally near, it offers none.",
    },
    {
      text: "Pages that you took down on purpose go into `removed`, with the day and what is in their place.",
    },
    {
      text: "`search` names the page that shows what was found, and `null` leaves the field out. `report` is where people can tell you about a wrong link. They see it only when a link of your own site led them here.",
    },
    {
      text: 'With `look="plain"` it is a sentence and a button, for an app. With `look="picture"` a scene fills the window, with the same button on it, and your own `<img>` can take its place:',
      code: '<NotFoundPage look="picture" picture={<img src="/pier.jpg" alt="" />} />',
    },
  ],
  accessibility:
    "The title says in words what is wrong, and is the page's `h1`. The number above it is only text. What was meant and the pages below the search are lists, each under its heading, and the search has a name of its own. The picture is decoration. The address, the guess and the way back come with the script, in a place that is kept for them. Only on a phone, a second and a third guess can move the search down by a line each, and the way back moves what stands below the section.",
} as const satisfies Item;
