import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-header-over-hero",
  category: "website-templates",
  family: "site-headers",
  title: "Site Header over a Picture",
  description: "See-through on the opening picture, solid as soon as the picture has gone.",
  stage: true,
  keywords: [
    "transparent header",
    "transparent navbar",
    "overlay header",
    "sticky header",
    "navigation bar",
    "hero header",
  ],
  usage: `import { HeroPictureFull } from "@/components/hero-picture-full/hero-picture-full";
import { SiteHeaderOverHero } from "@/components/site-header-over-hero/site-header-over-hero";

export default function Page() {
  return (
    <>
      <SiteHeaderOverHero over="picture" />
      <main>
        <HeroPictureFull id="picture" underHeader />
      </main>
    </>
  );
}`,
  makeItYours: [
    {
      text: "Give the section with your picture an `id`, and tell it to the bar as `over`. The picture itself says when it has gone, so it may have any height. Full Picture Hero keeps the bar's room free with `underHeader`; another section needs 6rem above its words.",
    },
    {
      text: "A page without a picture says so with `over={null}`: the bar is solid from the start and takes its room. In a layout that stays while the pages change, tell it by the address, and pass `path` as well.",
      code: '<SiteHeaderOverHero path={path} over={path === "/" ? "picture" : null} />',
    },
    {
      text: '`tone="dark"` puts dark words on a light shade, for a bright picture. Take the same for the hero.',
    },
    {
      text: "The links, the button and the logo stand in `site-header-over-hero-data.tsx`. The logo has to be seen on the picture and on the page: one drawn in `currentColor` does so by itself. If it is wider than 144 px, say so in rem as `logoWidth`, as the width at which the links move into the sheet follows from it and from their words.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes through the bar, or through the open sheet." },
    { keys: "Enter or Space on Menu", action: "Opens the sheet with all links." },
    { keys: "Escape", action: "Closes the sheet and goes back to its button." },
  ],
  accessibility:
    "The links are a list in a navigation named Main. On the picture a shade behind the bar keeps the words at 4.5:1 or more, whatever the picture is, and ground and words change together. In forced colours and with reduced transparency the bar is solid from the start. A place that a link leads to stops below the bar. Put a Skip Link before it. Without scripts the bar keeps its shade all the way down the page, and all links stand in it.",
  motion:
    "The ground fades in within a fifth of a second, and the sheet slides in. With reduced motion both are there at once.",
} as const satisfies Item;
