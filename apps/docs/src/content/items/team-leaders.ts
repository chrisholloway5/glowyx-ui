import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "team-leaders",
  category: "website-templates",
  family: "team",
  title: "Team: Few and Large",
  description: "Two to four people with tall pictures and a paragraph each, changing sides.",
  keywords: ["founders", "partners", "leadership", "board", "about us", "our team", "management"],
  makeItYours: [
    {
      text: "The people stand in `team-leaders-data.tsx`. `picture` is the address of a photo, best one that is taller than wide, and `focalPoint` says where the face is, so that it stays in sight on a phone, where the picture is less tall.",
      code: '{ id: "maud", name: "Maud Everlant", role: "Gardens", picture: "/people/maud.jpg", focalPoint: { x: 0.5, y: 0.3 } }',
    },
    {
      text: "`words` is the large sentence. With `said: true` it is a quotation, word for word, and gets the quotation marks of the page's language. Leave `said` out for a sentence about them.",
    },
    {
      text: "`about` takes a text, or paragraphs and links of your own.",
      code: 'about: (\n  <>\n    <p>Was a joiner before he was an architect.</p>\n    <p>\n      Teaches on Fridays, <a href="/school">at the evening school</a>.\n    </p>\n  </>\n)',
    },
    {
      text: "On a page that begins with this section, `priority` loads the first photo at once.",
      code: "<TeamLeaders priority />",
    },
    {
      text: "Two to four people suit it. For more take a section with small pictures, and for one a letter.",
    },
  ],
  accessibility:
    "A section named by its title, with an article for each person. An article begins with the name as a heading, also where the picture stands above or before it, so that whoever jumps from heading to heading misses nothing. The pictures are decoration beside the names. A sentence is marked as a quotation only when somebody has said it.",
} as const satisfies Item;
