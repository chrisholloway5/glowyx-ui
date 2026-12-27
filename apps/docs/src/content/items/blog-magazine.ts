import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "blog-magazine",
  category: "website-templates",
  family: "blog-pages",
  title: "Blog: Front Page",
  description: "A front page with sections: a lead story, briefs, an opinion column and topics.",
  keywords: [
    "magazine",
    "newspaper",
    "news site",
    "front page",
    "newsroom",
    "lead story",
    "breaking news",
  ],
  makeItYours: [
    {
      text: "Pass everything that may stand there as `pieces`, in any order, and choose the top by id: `lead`, `beside` and `opinions`. The bands take what is left, newest first, so no piece is on the page twice. A subject with one piece left has no band.",
    },
    {
      text: "On a quiet day give the lead `media: null`. It stands there without a picture, and with a larger title.",
    },
    {
      text: "A story that goes on has `updates`. The last three stand below it, and its line says when the newest came.",
    },
    {
      text: "`now` is when the page was put together. What is of that day has its time, and the rest its date, on the paper's own clock.",
      code: '<BlogMagazine now={new Date().toISOString()} timeZone="Europe/London" pieces={pieces} />',
    },
    {
      text: "Every two minutes the page asks how much has come out since. That request is a sample and finds nothing: put your own into `countSince` in `blog-magazine-sample.ts`.",
    },
    {
      text: "Below Header: Publication, which has the date already, write the time alone.",
      code: '<BlogMagazine labels={{ asOf: (time) => "As of " + time }} />',
    },
  ],
  accessibility:
    "The order in the page is the one on a phone: the lead, the briefs, the opinions, then the subjects. Each part has a heading. How much has come out since is a polite status with a button beside it, and nothing changes under the reader before the button is pressed.",
} as const satisfies Item;
