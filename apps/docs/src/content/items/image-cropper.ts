import type {
  ImageCropperAreaOwnProps,
  ImageCropperOwnProps,
  ImageCropperRatiosOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const cropper: PropDocs<ImageCropperOwnProps> = {
  src: {
    type: "string | Blob",
    description:
      "The picture: a File that somebody chose, or an address. While it is empty, the picture is on its way.",
  },
  mode: {
    type: '"frame" | "selection"',
    default: '"frame"',
    description:
      "frame: the picture moves under a frame that stays, for a profile picture or a cover. selection: a box with handles over a picture that stays.",
  },
  shape: {
    type: '"rectangle" | "circle"',
    default: '"rectangle"',
    description: "Draws the guide round. The file is a rectangle all the same.",
  },
  ratio: {
    type: "number | null",
    description:
      "Width divided by height. null leaves it free, which only a selection can be. Use with onRatioChange to control it.",
  },
  defaultRatio: {
    type: "number | null",
    default: "1, or null for a selection that isn't a circle",
    description: "The first ratio, when you do not control it.",
  },
  onRatioChange: {
    type: "(ratio: number | null) => void",
    description: "Called when another shape is chosen.",
  },
  crop: {
    type: "{ x, y, width, height }",
    description:
      "The chosen part, in pixels of the picture as it is seen once it is flipped and turned. Use with onCropChange to control it. One that doesn't fit is moved and cut until it does.",
  },
  defaultCrop: {
    type: "{ x, y, width, height }",
    default: "the largest, in the middle",
    description: "The first part, for the first picture. Another src begins with its largest part.",
  },
  onCropChange: {
    type: "(crop) => void",
    description: "Called with whole pixels while the part changes.",
  },
  onCropCommitted: {
    type: "(crop) => void",
    description: "Called with whole pixels once a drag, a key or a slider has let go.",
  },
  rotation: { type: "number", description: "Clockwise, in degrees." },
  defaultRotation: { type: "number", default: "0", description: "The first rotation." },
  onRotationChange: {
    type: "(rotation: number) => void",
    description: "Called with degrees above -180, up to 180.",
  },
  flip: {
    type: "{ x: boolean; y: boolean }",
    description:
      "Mirrors the picture from side to side (x) or from top to bottom (y), before it is turned.",
  },
  defaultFlip: {
    type: "{ x: boolean; y: boolean }",
    default: "neither",
    description: "How it is mirrored at first.",
  },
  onFlipChange: { type: "(flip) => void", description: "Called when it is mirrored." },
  minWidth: {
    type: "number",
    default: "1",
    description:
      "How many pixels of the picture the part has to have across. The zoom ends there and says so. A picture with fewer gives what it has, and tooSmall is true.",
  },
  minHeight: { type: "number", default: "1", description: "The same, from top to bottom." },
  maxZoom: {
    type: "number",
    default: "5, or 20 for a selection",
    description: "How much smaller than the largest part the smallest is.",
  },
  grid: {
    type: '"moving" | "always" | "none"',
    default: '"moving"',
    description: "When the lines at each third show.",
  },
  disabled: { type: "boolean", default: "false", description: "Nothing can be changed." },
  crossOrigin: {
    type: '"anonymous" | "use-credentials" | null',
    default: '"anonymous"',
    description:
      "How a picture of another site is asked for. That site has to allow it, or no file can be made of it. null shows it without asking, for when you only want the numbers.",
  },
  labels: {
    type: "Partial<ImageCropperLabels>",
    description:
      "Every word of it, for another language: area, horizontal, vertical, horizontalValue, verticalValue, width, height, sizeValue, result, limit, tooSmall, loading, error, zoom, zoomOut, zoomIn, angle, turnLeft, turnRight, ratios and free. Those with a number are functions.",
  },
  actionsRef: {
    type: "Ref<ImageCropperActions>",
    description: "The functions of useImageCropper, for a button outside of the cropper.",
  },
};

const area: PropDocs<ImageCropperAreaOwnProps> = {
  errorAction: {
    type: "ReactNode",
    description:
      "What to offer in place of a picture that can't be shown, such as a button to choose another.",
  },
};

const ratios: PropDocs<ImageCropperRatiosOwnProps> = {
  ratios: {
    type: "readonly { label: string; ratio: number | null }[]",
    default: "Free, 1:1, 4:3 and 16:9",
    description: "The shapes to choose from. Free is there for a selection only.",
  },
};

export default {
  kind: "component",
  id: "image-cropper",
  title: "Image Cropper",
  description: "Lets people choose the part of a picture to keep, and gives back the file.",
  category: "media",
  keywords: ["crop", "avatar crop", "profile picture", "rotate image", "resize image", "photo"],
  imports: ["ImageCropper", "ImageCropperArea", "ImageCropperZoom", "useImageCropper"],
  usage: `export function ProfilePicture({ photo }: { photo: File }) {
  return (
    <ImageCropper src={photo} shape="circle">
      <ImageCropperArea />
      <ImageCropperZoom />
      <SaveButton />
    </ImageCropper>
  );
}

function SaveButton() {
  const { getFile } = useImageCropper();

  async function save() {
    const data = new FormData();
    data.set("picture", await getFile({ width: 512 }));
    await fetch("/api/picture", { method: "POST", body: data });
  }

  return <button type="button" onClick={save}>Save</button>;
}`,
  clientUsage: true,
  examples: [
    "image-cropper-profile",
    "image-cropper-banner",
    "image-cropper-free",
    "image-cropper-rotate",
    "image-cropper-in-a-dialog",
  ],
  exampleTitles: {
    "image-cropper-profile": "A profile picture",
    "image-cropper-banner": "A banner with enough pixels",
    "image-cropper-free": "A selection with handles",
    "image-cropper-rotate": "A crooked horizon",
    "image-cropper-in-a-dialog": "Choose, crop, save",
  },
  props: [
    { component: "ImageCropper", rows: cropper, inherits: renderNote("div") },
    { component: "ImageCropperArea", rows: area, inherits: renderNote("div") },
    { component: "ImageCropperRatios", rows: ratios, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      mode: ["frame", "selection"],
      shape: ["rectangle", "circle"],
      grid: ["moving", "always"],
      state: ["default", "disabled", "loading", "error"],
    },
    except: [
      {
        when: { state: ["loading", "error"], mode: ["selection"] },
        why: "Without a picture both modes look the same.",
      },
      {
        when: { state: ["loading", "error"], shape: ["circle"] },
        why: "Without a picture there is no guide.",
      },
      {
        when: { state: ["loading", "error"], grid: ["always"] },
        why: "Without a picture there are no lines.",
      },
    ],
  },
  notes: [
    {
      id: "file",
      title: "The file",
      text: "`getFile` cuts the part out of the picture itself, not out of what is on the screen, so it has all the pixels there are. `width` or `height` makes it smaller, `type` and `quality` say how it is written: WebP at 0.9 by default. The way a phone was held is taken into account, and what the camera wrote into the file, such as the place, isn't carried over. When it can't make a file, it rejects with an `ImageExportError`, whose `reason` says why.",
    },
    {
      id: "numbers",
      title: "Only the numbers",
      text: "To cut on your server, send `crop`, `rotation` and `flip` from `useImageCropper` instead. The order is: mirror, turn clockwise, then cut. The crop counts from the top left corner of the turned picture, in whole pixels, and never holds an empty corner.",
      code: 'const { crop, rotation, flip } = useImageCropper();\n\nawait sharp(photo)\n  .autoOrient()\n  .flop(flip.x)\n  .flip(flip.y)\n  .rotate(rotation)\n  .extract({ left: crop.x, top: crop.y, width: crop.width, height: crop.height })\n  .toFile("picture.webp");',
    },
    {
      id: "height",
      title: "Its height",
      text: "The area is as wide as its parent and three quarters as high, at most 70% of the window. A class such as `aspect-square` or `aspect-auto h-80` on `ImageCropperArea` changes that. The part that is chosen stays the same whatever the size, also in a dialog that is still opening.",
    },
    {
      id: "formats",
      title: "Pictures it can't show",
      text: "What the browser can't show, it can't cut. Most browsers can't show HEIC, the format of many phones, though iOS turns it into JPEG when your file input asks for `accept=\"image/jpeg\"`. Pass a button as `errorAction`, so that people can choose another file at once.",
    },
    {
      id: "own-controls",
      title: "Controls of your own",
      text: "`useImageCropper` works in every component inside. Beside the values it has `cropTo`, `zoomTo`, `rotateTo`, `mirror`, `shapeTo` and `reset`. For a button outside, such as the one that submits a form, pass a ref as `actionsRef`.",
    },
  ],
  keyboard: [
    {
      keys: "Arrow keys",
      action:
        "On the position, move the part by a hundredth of the picture, in all four directions from either slider. On the width or height of a selection, move its lower right corner.",
    },
    { keys: "Shift + Arrow keys", action: "Do so in steps ten times as large." },
    { keys: "Home or End", action: "Go to one edge of the picture or the other." },
    { keys: "Escape", action: "Breaks off a drag, and puts back the part from before." },
  ],
  accessibility:
    "For a screen reader the part is a pair of sliders, “Left and right” and “Up and down”, whose values say how many pixels it is from the edge; a selection has its width and height too. Once it has settled, its size is announced. Whoever can't drag presses a place in the picture to bring it to the middle, and uses the buttons and sliders below; the zoom makes a selection smaller. The wheel zooms with Ctrl or Command only, so a plain one scrolls the page. What the picture shows can't be told to somebody who doesn't see it: let them keep the whole picture.",
  motion:
    "The lines at each third fade in over 150 ms; at once with reduced motion. Nothing else moves by itself.",
  size: {
    limit: 8200,
    why: "Mouse, fingers, wheel and keys for two modes, four controls and every word of them are one job here. Apps that don't import it don't carry it.",
  },
  variables: [
    {
      name: "--glowyx-image-cropper-radius",
      type: "radius",
      default: "var(--glowyx-radius-media, calc(var(--radius) * 1.25))",
      description: "The corner of the place for the picture.",
      part: "image-cropper-area",
    },
    {
      name: "--glowyx-image-cropper-max-height",
      default: "70svh",
      description: "The most height of the picture.",
      part: "image-cropper-area",
    },
  ],
} as const satisfies Item;
