import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "bento-gallery",
  title: "Bento: Picture Mosaic",
  description: "Pictures of mixed sizes with short captions, for places, projects and events.",
  category: "website-templates",
  family: "bento",
  keywords: [
    "photo gallery",
    "image mosaic",
    "picture grid",
    "lightbox gallery",
    "hotel photos",
    "venue",
    "masonry",
  ],
  makeItYours: [
    {
      text: "The pictures stand in `bento-gallery-data.tsx`, and are drawn in `bento-gallery-pictures.ts`, which you can delete once yours are there. The first picture is the largest, so put the best one first:",
      code: '{\n  src: "/house/jetty-2400.jpg",\n  srcSet: "/house/jetty-600.jpg 600w, /house/jetty-1200.jpg 1200w, /house/jetty-2400.jpg 2400w",\n  alt: "A red wooden house, mirrored in a lake at dusk",\n  width: 2400,\n  height: 1600,\n  caption: "The house, from the end of the jetty",\n  focus: { x: 0.68, y: 0.45 },\n}',
    },
    {
      text: "Give each picture its `focus`: the point that must stay in sight, as parts of its width and height. The same picture is cut to a high tile on a phone and to a wide one on a tablet.",
    },
    {
      text: "One to nine pictures close to a full rectangle at every width, and you choose no sizes. From the tenth on, pictures have no tile, and are there once one has been opened.",
    },
    {
      text: "`words` is the tile in your own colour, which stands after the third picture. `words={null}` leaves it out, and the pictures close up. `more` leads to the page with all of them.",
    },
    {
      text: "The section runs on the server, and only the mosaic in the browser. From a page on the server, pass `labels` that are texts, and change `count` in the data file.",
    },
  ],
  accessibility:
    "A section named by its title, with a list of links. Each link is named by what its picture shows and by its caption, and the name of the list says that they open larger. The order on the screen is the order in the page, for the Tab key too. What opens is a dialog with the keys of a Lightbox, and closing it brings the focus back to the picture. Without a script the links lead to the files. Captions stand on black that is dark enough for them on a white picture. The alternative text is yours to write: say what can be seen, and leave the rest to the caption.",
} as const satisfies Item;
