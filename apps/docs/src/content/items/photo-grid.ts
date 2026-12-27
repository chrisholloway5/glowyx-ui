import type { PhotoGridItemOwnProps, PhotoGridOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const grid: PropDocs<PhotoGridOwnProps> = {
  photos: {
    type: "readonly PhotoGridPhoto[]",
    description:
      "The photos, in order: `src`, `alt`, `width` and `height` of the file, and if you like `caption`, `href`, `srcSet`, `thumbnail` and `id`. Without any, nothing is drawn.",
  },
  label: {
    type: "string",
    default: '"Photos"',
    description: "Names the list, and the lightbox.",
  },
  layout: {
    type: '"rows" | "squares"',
    default: '"rows"',
    description: "Rows of even height in which each photo keeps its shape, or squares.",
  },
  rowHeight: {
    type: "Responsive<number>",
    default: "220",
    description:
      "The least height of a row, in px. Rows grow from there until they are full, at most to twice as much, and the last one keeps it. With squares it is the least width of one, but three of them always fit beside each other.",
  },
  respondTo: {
    type: '"screen" | "container"',
    default: '"screen"',
    description:
      "Whether the widths in rowHeight are widths of the screen or of the nearest container around the grid.",
  },
  gap: {
    type: '"sm" | "md" | "lg"',
    default: '"sm"',
    description: "The room between the photos: 4, 8 or 16px.",
  },
  caption: {
    type: '"none" | "below" | "overlay"',
    default: '"none"',
    description:
      "Where the captions are. overlay lays them on the photo while the pointer or the focus is there, and always on a touch screen and where nothing can be pressed.",
  },
  lightbox: {
    type: "boolean | LightboxContentProps",
    default: "false",
    description:
      "Opens the photos large in a Lightbox. An object chooses its buttons, its thumbnails and its words.",
  },
  onPhotoClick: {
    type: "(index: number, event: MouseEvent) => void",
    description:
      "Called with the number of the pressed photo, from 0. A photo with an href stays a link: event.preventDefault() keeps the browser here, for a router.",
  },
  renderPhoto: {
    type: "(photo: PhotoGridPhoto, state: { index: number; sizes: string }) => ReactNode",
    description:
      "Draws the picture, for an image component of your framework. It fills the room it has.",
  },
  eager: {
    type: "number",
    default: "0",
    description:
      "How many of the first photos are loaded at once, for a grid that is in sight when the page opens. The others are loaded on the way to them.",
  },
  selectable: {
    type: "boolean",
    default: "false",
    description: "Puts a checkbox on each photo.",
  },
  value: {
    type: "readonly string[]",
    description: "The ids of the selected photos, or their src, when you hold them yourself.",
  },
  defaultValue: { type: "readonly string[]", description: "Those that are selected at first." },
  onValueChange: {
    type: "(value: string[]) => void",
    description: "Called with all that are selected now.",
  },
  name: {
    type: "string",
    description: "Sends the selected ones with a form, each under this name.",
  },
  photoLabel: {
    type: "(position: number) => string",
    default: '"Photo 4"',
    description: "What a photo without an alt is called when it can be pressed.",
  },
  selectLabel: {
    type: "(name: string) => string",
    default: '"Select A red hut"',
    description: "Names a photo's checkbox.",
  },
  countLabel: {
    type: "(count: number) => string",
    default: '"3 photos selected"',
    description: "What a screen reader hears after a choice.",
  },
};

const item: PropDocs<PhotoGridItemOwnProps> = {
  photo: { type: "PhotoGridPhoto", required: true, description: "The photo." },
  children: {
    type: "ReactNode",
    description:
      "What lies on it, such as a menu or a ring while it is uploaded. Place it with a class such as absolute.",
  },
};

export default {
  kind: "component",
  id: "photo-grid",
  title: "Photo Grid",
  description: "Many photos in even rows or squares, laid out before any of them loads.",
  category: "media",
  keywords: [
    "gallery",
    "image grid",
    "justified gallery",
    "photo wall",
    "image list",
    "select photos",
    "thumbnails",
  ],
  imports: ["PhotoGrid"],
  usage: `const photos = [
  { src: "/coast/lighthouse.jpg", alt: "A lighthouse at sunset", width: 3000, height: 2000 },
  { src: "/coast/pier.jpg", alt: "A hut at the end of a pier", width: 2000, height: 3000 },
];

export function Gallery() {
  return <PhotoGrid photos={photos} label="A weekend at Saltmere" lightbox />;
}`,
  examples: [
    "photo-grid-basic",
    "photo-grid-squares",
    "photo-grid-lightbox",
    "photo-grid-select",
    "photo-grid-items",
    "photo-grid-more",
  ],
  exampleTitles: {
    "photo-grid-basic": "Rows of even height",
    "photo-grid-squares": "Squares with captions",
    "photo-grid-lightbox": "Opening them large",
    "photo-grid-select": "Choosing some of them",
    "photo-grid-items": "With something on a photo",
    "photo-grid-more": "Loading more",
  },
  panel: {
    example: "photo-grid-basic",
    stage: "wide",
    controls: {
      PhotoGrid: {
        rowHeight: { range: [80, 320, 20] },
        respondTo: false,
        eager: false,
        name: false,
        // Its photos have none.
        caption: false,
      },
    },
  },
  notes: [
    {
      id: "rows",
      title: "How the rows come about",
      text: "Each photo is at first as wide as it has to be at `rowHeight`. As many as fit stand beside each other, and grow together until the row is full, so all in it are of one height. The last row isn't stretched. A photo that is alone in its row stops at twice the height and is cut a little. The stylesheet does all that, with no script: a server sends the photos where they stay, and they come in the order of your list.",
    },
    {
      id: "sizes",
      title: "Give the size of each file",
      text: "`width` and `height` are those of the file, and only their proportion counts. Keep them with your photos, since nobody else knows them before a file is loaded. A photo without them gets the room of a 3:2 one and is cut to that. So is a tower to 9:16 and a strip to 5:1. With a `srcSet` the browser is told how wide the photo will be, and takes a file that is large enough.",
      code: 'const photos = [\n  {\n    src: "/coast/pier.jpg",\n    srcSet: "/coast/pier-600.jpg 600w, /coast/pier-1200.jpg 1200w",\n    alt: "A hut at the end of a pier",\n    width: 3000,\n    height: 2000,\n  },\n];',
    },
    {
      id: "pressing",
      title: "What a press does",
      text: "Nothing at first. `lightbox` opens the photo large, `href` of a photo leads to a page of its own, and `onPhotoClick` calls you. For a router set both of the last two: the photo stays a link that can be opened in a new tab, and a plain press is yours.",
      code: "<PhotoGrid\n  photos={photos}\n  onPhotoClick={(index, event) => {\n    event.preventDefault();\n    router.push(photos[index].href);\n  }}\n/>",
    },
    {
      id: "selecting",
      title: "Selecting",
      text: "`value` holds the `id` of each selected photo, or its `src` if it has none. With Shift held, a press selects all from the last pressed one to this one, or takes them all back. Where nothing else opens, the whole photo can be pressed. What is in `value` and not in this grid stays in it, so several grids can share one selection, such as one for each day.",
    },
    {
      id: "own-items",
      title: "Items of your own",
      text: "Put a PhotoGridItem for each photo into the grid in place of `photos`, and into that what lies on the photo. The grid reads `photo` from its children, also through fragments: a component of yours that draws an item takes the same prop and hands it on. Another `li` may stand among them, such as one with a button that adds photos.",
      code: '<PhotoGrid label="Photos of the flat">\n  {photos.map((photo) => (\n    <PhotoGridItem key={photo.src} photo={photo}>\n      <IconButton label="Delete" className="absolute end-1 top-1">\n        <TrashIcon />\n      </IconButton>\n    </PhotoGridItem>\n  ))}\n</PhotoGrid>',
    },
    {
      id: "own-picture",
      title: "With the image component of a framework",
      text: "`renderPhoto` draws the picture, and gets the `sizes` to hand on. Keep the function outside of your component, or in useCallback: then a press draws one photo again, and not all of them.",
      code: "const renderPhoto = (photo, { sizes }) => (\n  <NextImage src={photo.src} alt={photo.alt} sizes={sizes} fill />\n);\n\n<PhotoGrid photos={photos} renderPhoto={renderPhoto} />",
    },
    {
      id: "which-one",
      title: "Photo Grid or Photo Collage",
      text: "For the two to five photos of a post, use Photo Collage: it makes one block of them, however many there are. For pictures between words and numbers, use Bento Grid.",
    },
  ],
  props: [
    {
      component: "PhotoGrid",
      rows: { ...grid, render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
    {
      component: "PhotoGridItem",
      rows: { ...item, render: renderRow, className: classNameRow },
      inherits: { ...renderNote("div"), text: "Also takes any li attribute. More on render in" },
    },
  ],
  variants: {
    axes: {
      layout: ["rows", "squares"],
      caption: ["none", "below", "overlay"],
      state: ["default", "selectable"],
      gap: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { gap: ["sm", "lg"], caption: ["below", "overlay"] },
        why: "The gap changes nothing about the captions.",
      },
      {
        when: { gap: ["sm", "lg"], state: ["selectable"] },
        why: "Nor does it change anything about the checkboxes.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Goes from photo to photo where they can be pressed, and to each checkbox.",
    },
    { keys: "Enter", action: "Opens the photo, or follows its link." },
    { keys: "Space", action: "On a checkbox: selects the photo, or takes it back." },
    {
      keys: "Shift + Space",
      action: "On a checkbox: does so for all from the last one to this one.",
    },
  ],
  accessibility:
    "A named list with an item for each photo, in the order that the eye sees, so Tab never jumps. A photo that opens something is a link or a button that is called by its `alt`, or by its number without one. Its checkbox is a real one and says which photo it is for, and after a choice a screen reader hears how many there are. A caption on a photo comes with the focus as with the pointer, and is always read. Around the focused photo there is a ring in two colours, which shows on any picture.",
  motion:
    "Captions fade in, and a selected photo shrinks a little. With reduced motion both happen at once.",
  variables: [
    {
      name: "--glowyx-photo-grid-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.75)",
      description: "The corner of the photos.",
      part: "photo-grid-frame",
    },
  ],
  size: {
    limit: 3_900,
    why: "It lays out, captions, opens and selects photos, and takes them as data or as items of your own.",
  },
} as const satisfies Item;
