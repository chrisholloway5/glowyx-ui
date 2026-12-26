import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "hero-screen-below",
  category: "website-templates",
  family: "heroes-product",
  title: "Hero with a Screen Below",
  description: "Centred words with a wide product screen beneath, the top of it above the fold.",
  keywords: ["hero", "product screenshot", "landing page", "saas", "app preview", "headline"],
  makeItYours: [
    {
      text: "The words stand in `hero-screen-below-data.tsx`, and each is a prop as well. A title of eight words or fewer keeps the screen above the fold on a small laptop.",
    },
    {
      text: "Put your product in place of the `SceneBoard`: a picture 2,240 px wide, of 16:10 or wider, with its `width` and `height` so that nothing jumps while it loads. `screenLabel` says in one sentence what is seen, so leave the picture's own `alt` empty. On a wide page the window shows the upper part of it, half as high as it is wide, and fades out below: what matters belongs at the top.",
      code: 'export const screen = (\n  <img src="/screens/week.webp" alt="" width={2240} height={1400} fetchPriority="high" />\n);',
    },
    {
      text: '`look="rising"` lets the window lie back at first and stand up while people scroll. For a photograph instead of a screen, set `address={null}`: the window then has no bar.',
    },
    {
      text: "The captions name what can be seen on the screen, up to four of them. `captions={null}` leaves them out.",
    },
  ],
  accessibility:
    "The section is a region with the title as its name. The title is the page's h1, or an h2 with `headingLevel={2}`. The window is one image with the sentence in `screenLabel` as its name, and the captions below say the same in real text, so nothing is told by the picture alone. In forced colours the picture doesn't fade, as the words on it would be lost.",
  motion:
    'Nothing moves by itself. With `look="rising"` the window stands up with the scrolling and not after it. With reduced motion it stands from the start.',
} as const satisfies Item;
