import type { LightboxContentOwnProps, LightboxProps, LightboxTriggerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<LightboxProps> = {
  items: {
    type: "LightboxItem[]",
    description:
      "The pictures and videos, in order. What an item holds is described below. Required.",
  },
  label: {
    type: "string",
    default: '"Photos"',
    description: 'Names the dialog, such as "A weekend at Saltmere".',
  },
  open: {
    type: "boolean",
    description: "Whether it is open, when you keep that yourself. Without items it stays closed.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it is open at first.",
  },
  onOpenChange: {
    type: "(open: boolean, details: LightboxChangeDetails) => void",
    description:
      "Called when it opens or closes, with the reason: a press beside the picture and a swipe down are both outside-press. details.cancel() leaves it as it is.",
  },
  index: {
    type: "number",
    description: "The number of the item on view, from 0, when you keep it yourself.",
  },
  defaultIndex: {
    type: "number",
    default: "0",
    description: "The first item on view.",
  },
  onIndexChange: {
    type: "(index: number) => void",
    description: "Called with the number of the next item, also just before a trigger opens it.",
  },
  loop: {
    type: "boolean",
    default: "true",
    description: "Whether the first comes after the last.",
  },
  children: {
    type: "ReactNode",
    description:
      "The triggers, wherever they stand, and a LightboxContent if the default one doesn't do.",
  },
};

const trigger: PropDocs<LightboxTriggerOwnProps> = {
  index: {
    type: "number",
    description: "The number of the item it opens, from 0. Required.",
  },
};

const content: PropDocs<LightboxContentOwnProps> = {
  zoom: {
    type: "boolean",
    default: "true",
    description: "Whether pictures can be enlarged, by wheel, pinch, double press and button.",
  },
  actions: {
    type: '("zoom" | "rotate" | "download" | "share" | "fullscreen" | "slideshow")[]',
    default: '["zoom", "download", "fullscreen"]',
    description: "The buttons beside the close button, in order.",
  },
  thumbnails: {
    type: '"none" | "below"',
    default: '"none"',
    description: "Whether a row with all of them stands below.",
  },
  caption: {
    type: '"below" | "panel"',
    default: '"below"',
    description: "Where the text stands: under the picture, or in a column beside it.",
  },
  backdrop: {
    type: '"dark" | "theme"',
    default: '"dark"',
    description: "Nearly black in both modes, or the page's own surface.",
  },
  renderItem: {
    type: "(item: LightboxItem, state: { index: number; current: boolean }) => ReactNode",
    description:
      "Draws a slide of another kind, such as a map. Give back undefined for pictures and videos.",
  },
  labels: {
    type: "Partial<LightboxLabels>",
    description: "Your words in place of the English ones.",
  },
  children: {
    type: "ReactNode | ((item: LightboxItem, index: number) => ReactNode)",
    description: "What stands in the caption's place, null for nothing. Default a LightboxCaption.",
  },
  container: containerRow("the lightbox"),
};

export default {
  kind: "component",
  id: "lightbox",
  title: "Lightbox",
  description: "Shows a page's pictures and videos large, one after the other.",
  category: "media",
  keywords: [
    "image viewer",
    "gallery",
    "photo viewer",
    "zoom",
    "full screen",
    "slideshow",
    "carousel",
  ],
  imports: ["Image", "Lightbox", "LightboxTrigger"],
  usage: `const photos = [
  { src: "/coast/lighthouse.jpg", alt: "A lighthouse at sunset", width: 3000, height: 2000 },
  { src: "/coast/pier.jpg", alt: "A hut at the end of a pier", width: 3000, height: 2000 },
];

export function Gallery() {
  return (
    <Lightbox items={photos} label="A weekend at Saltmere">
      {photos.map(({ src, alt }, index) => (
        <LightboxTrigger key={src} index={index}>
          <Image src={src} alt={alt} ratio="square" />
        </LightboxTrigger>
      ))}
    </Lightbox>
  );
}`,
  examples: [
    "lightbox-gallery",
    "lightbox-single",
    "lightbox-captions-panel",
    "lightbox-mixed",
    "lightbox-controlled",
  ],
  picture: { press: "A lighthouse" },
  exampleTitles: {
    "lightbox-single": "One picture in an article",
    "lightbox-captions-panel": "Long texts beside the pictures",
    "lightbox-mixed": "Pictures and a video",
    "lightbox-controlled": "Kept in the address",
  },
  notes: [
    {
      id: "items",
      title: "What an item holds",
      text: '`src` and `alt` are all it needs. Give `width` and `height` of the file, and its place is right before it is loaded. `thumbnail` is a small version, for the row and for the time until the large file is there; without it the picture in the trigger does that. `srcSet` offers the file in several sizes. A video has `type: "video"`, a `poster` and `tracks` for its captions. `download` and `share` take other addresses, and `download: false` takes the button away.',
      code: 'const photos: LightboxItem[] = [\n  {\n    src: "/coast/lighthouse.jpg",\n    thumbnail: "/coast/lighthouse-400.jpg",\n    alt: "A lighthouse at sunset",\n    width: 3000,\n    height: 2000,\n    caption: "Saltmere, in May",\n  },\n  {\n    type: "video",\n    src: "/coast/waves.mp4",\n    poster: "/coast/waves.jpg",\n    alt: "Waves on the harbour wall",\n    tracks: [{ src: "/coast/waves.vtt", srcLang: "en", label: "English", default: true }],\n  },\n];',
    },
    {
      id: "links",
      title: "The triggers are links",
      text: "Each leads to the large file. So a press with Ctrl or Command opens it in a new tab, and without JavaScript the pictures can still be seen. A gallery of twenty that shows only six has six triggers: the others are reached inside.",
    },
    {
      id: "what-it-has",
      title: "Choosing what it has",
      text: "Lightbox draws a LightboxContent by itself. Put one in to set its buttons, its thumbnails and its texts. Its children stand in the caption's place, for example to add a button under a LightboxCaption. A LightboxThumbnails can stand there too, if you want the row beside a text.",
      code: '<LightboxContent thumbnails="below" actions={["share"]}>\n  {(item) => (\n    <>\n      <LightboxCaption />\n      <Button size="sm" variant="secondary" onClick={() => order(item)}>\n        Order a print\n      </Button>\n    </>\n  )}\n</LightboxContent>',
    },
    {
      id: "files-of-another-host",
      title: "Files of another host",
      text: "Browsers save a file from the page's own host. One from another host opens in a new tab instead, unless that host sends it as an attachment: point `download` at such an address.",
    },
    {
      id: "which-one",
      title: "Lightbox, Carousel or Dialog",
      text: "To leaf through pictures on the page itself, use Carousel. For a picture together with a form or a choice, use Dialog.",
    },
  ],
  props: [
    { component: "Lightbox", rows: root },
    {
      component: "LightboxTrigger",
      rows: trigger,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any attribute of a link. More on render in",
      },
    },
    {
      component: "LightboxContent",
      rows: content,
      inherits: {
        text: "Every other prop goes to",
        label: "Base UI's Dialog Popup",
        href: "https://base-ui.com/react/components/dialog",
      },
    },
  ],
  // Open, it would take the focus from the panel.
  panel: { controls: { Lightbox: { defaultOpen: false } } },
  variants: {
    axes: {
      backdrop: ["dark", "theme"],
      thumbnails: ["none", "below"],
      caption: ["below", "panel"],
      state: ["loaded", "error"],
    },
    except: [
      {
        when: { state: ["error"], caption: ["panel"] },
        why: "What stands in a broken picture's place is the same beside a panel.",
      },
    ],
  },
  keyboard: [
    { keys: "Left or Right Arrow", action: "Shows the one on that side." },
    { keys: "Page Up or Page Down", action: "Shows the previous or the next one." },
    { keys: "Home or End", action: "Shows the first or the last one." },
    { keys: "+ or −", action: "Enlarges the picture or makes it smaller. 0 fits it again." },
    { keys: "Arrow keys on an enlarged picture", action: "Move it." },
    { keys: "Escape", action: "Fits an enlarged picture again. After that it closes." },
  ],
  accessibility:
    "It is a dialog, so the page behind it rests and the focus stays inside. Closing it moves the focus to the picture that was on view, if that has a trigger. After each move a screen reader says the place and the `alt`, as in “3 of 12, A lighthouse at sunset”. All that swiping and pinching do can also be done with buttons and keys. A slideshow stops at the first press of a key or of the pointer, and waits while a video plays. A video with speech needs captions in `tracks`.",
  motion:
    "A picture grows out of its thumbnail in 200 ms and shrinks back into it. The next one slides in. With reduced motion they fade instead.",
  size: {
    limit: 10000,
    why: "Swiping, zooming, turning, videos, thumbnails and the slideshow all belong to one viewer.",
  },
  variables: [
    {
      name: "--glowyx-lightbox-thumb-size",
      default: "3.5rem",
      description: "How large a small picture in the strip is.",
      part: "lightbox-thumbnail",
    },
    {
      name: "--glowyx-lightbox-thumb-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of a small picture in the strip.",
      part: "lightbox-thumbnail",
    },
  ],
} as const satisfies Item;
