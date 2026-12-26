import type {
  GeneratedImageActionsOwnProps,
  GeneratedImageGroupOwnProps,
  GeneratedImageOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const image: PropDocs<GeneratedImageOwnProps> = {
  status: {
    type: "RunStatus",
    default: '"done"',
    description:
      'Where the work is: "pending", "running", "waiting", "done", "error" or "stopped". Another word counts as pending.',
  },
  src: {
    type: "string | null",
    description:
      'The address of the finished picture. It shows once status is "done" and it can be drawn whole.',
  },
  previewSrc: {
    type: "string | null",
    description: "The address of a rough early picture. A newer one takes its place without a gap.",
  },
  alt: {
    type: "string",
    description:
      "What the picture shows, in words. Not the prompt: that is a wish. Many image models give a description back.",
  },
  prompt: {
    type: "string",
    description: "What was asked for. Screen readers offer it as the picture's description.",
  },
  ratio: {
    type: "number",
    default: "1",
    description:
      "Width divided by height of the picture that is to come. The tile has this shape from the start.",
  },
  progress: {
    type: "number | null",
    description: "How far it is, from 0 to 100, if you know. Shown as a number and a line.",
  },
  error: {
    type: "ReactNode",
    description:
      'Why there is none, for the status "error": a failure, or a request that isn\'t carried out.',
  },
  onRetry: {
    type: "() => void",
    description: "Shows a button that tries again after a failure or a stop.",
  },
  variant: {
    type: '"veil" | "grain" | "plain"',
    default: '"veil"',
    description:
      "What stands there until the picture comes: slow clouds of light, points that thicken, or a grey surface.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "At most 160, 320 or 512px wide. In a group it fills its place.",
  },
  href: {
    type: "string",
    description:
      "Where the picture opens large. In a group with a choice GeneratedImageActions has a button for it.",
  },
  render: {
    type: "ReactElement",
    description:
      "Another element around the picture, such as a router's link, or a button that opens a dialog.",
  },
  value: { type: "string", description: "What stands for this one in a group with a choice." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the percentage. Default the reader's own.",
  },
  labels: {
    type: "Partial<GeneratedImageLabels>",
    description: "The words: pending, running, waiting, stopped, ready, failed, broken and retry.",
  },
  children: {
    type: "ReactNode",
    description: "GeneratedImageActions. They show once the picture is there.",
  },
};

const group: PropDocs<GeneratedImageGroupOwnProps> = {
  count: {
    type: "number",
    description:
      "How many versions were asked for. Those that aren't there yet keep a place. By default as many as there are.",
  },
  layout: {
    type: '"grid" | "row"',
    default: '"grid"',
    description: "Two beside each other, or as many as fit.",
  },
  value: {
    type: "string | null",
    description:
      "The chosen one, by its value. null for none. With this, defaultValue or onValueChange one can be chosen.",
  },
  defaultValue: { type: "string | null", description: "The one chosen at the start." },
  onValueChange: { type: "(value: string) => void", description: "Runs when somebody chooses." },
  label: { type: "string", default: '"Pictures"', description: "Names the group." },
  makingLabel: {
    type: "(count: number) => string",
    description: 'Said aloud when the work begins. Default "Making 4 pictures".',
  },
  readyLabel: {
    type: "(ready: number, count: number) => string",
    description:
      'Said aloud once, when none is on its way any more. Default "3 of 4 pictures are ready".',
  },
};

const actions: PropDocs<GeneratedImageActionsOwnProps> = {
  showDownload: {
    type: "boolean",
    default: "true",
    description: "Whether there is a button that saves the picture.",
  },
  fileName: {
    type: "string",
    default: '"picture"',
    description: "The name of the saved file. Its ending comes from the picture.",
  },
  onRegenerate: {
    type: "() => void",
    description: "Shows a button that makes the picture once more.",
  },
  onUse: {
    type: "() => void",
    description: "Shows a button that takes this picture as the start of the next.",
  },
  labels: {
    type: "Partial<GeneratedImageActionsLabels>",
    description: "The names of the buttons: download, regenerate, use and open.",
  },
  children: {
    type: "ReactNode",
    description: "More buttons, such as IconButtons of the size sm.",
  },
};

export default {
  kind: "component",
  id: "generated-image",
  title: "Generated Image",
  description: "Keeps the place of a picture that a model is making, then shows it sharp.",
  category: "ai",
  keywords: [
    "ai image",
    "image generation",
    "text to image",
    "image placeholder",
    "progressive image",
    "image variations",
    "diffusion",
  ],
  imports: ["GeneratedImage"],
  usage: '<GeneratedImage status="running" progress={40} alt="A paper boat on a lake" />',
  examples: [
    "generated-image-basic",
    "generated-image-four-versions",
    "generated-image-rough-to-sharp",
    "generated-image-declined",
  ],
  exampleTitles: {
    "generated-image-basic": "From waiting to finished",
    "generated-image-four-versions": "Choose one of four",
    "generated-image-rough-to-sharp": "Rough versions first",
    "generated-image-declined": "A request that isn't carried out",
  },
  notes: [
    {
      id: "shape",
      title: "Nothing jumps",
      text: "Give the `ratio` that you ask the model for. The tile has that shape before there is a picture, and keeps it whatever comes. A picture of another shape is shown whole, with the grey of the tile beside it.",
      code: "<GeneratedImage\n  status={job.status}\n  src={job.url}\n  ratio={16 / 9}\n  alt={job.description}\n/>",
    },
    {
      id: "versions",
      title: "Several versions",
      text: "`GeneratedImageGroup` keeps a place for each version you asked for. They come one by one, and one that fails leaves the others alone. With `onValueChange` one can be chosen: they are then radio buttons, those that are still made can't be chosen yet, and the way to the large picture moves into `GeneratedImageActions`.",
      code: "<GeneratedImageGroup count={4} value={chosen} onValueChange={setChosen}>\n  {pictures.map((picture) => (\n    <GeneratedImage key={picture.id} value={picture.id} src={picture.url} alt={picture.alt} />\n  ))}\n</GeneratedImageGroup>",
    },
    {
      id: "download",
      title: "Saving it",
      text: "The download button fetches the picture first, because browsers don't save files of another site by a link. If that site doesn't allow it (CORS), the picture opens in a new tab, to be saved there.",
    },
    {
      id: "rough",
      title: "Rough versions",
      text: "`previewSrc` takes an address or a `data:` URL. Each is decoded before it shows, and the one before stays until then. When versions come faster than that, only the newest is drawn.",
    },
  ],
  props: [
    {
      component: "GeneratedImage",
      rows: image,
      inherits: {
        text: "Every other prop goes to the tile. Its attributes are in",
        label: "MDN's page on div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
    { component: "GeneratedImageGroup", rows: group },
    { component: "GeneratedImageActions", rows: actions },
  ],
  variants: {
    axes: {
      variant: ["veil", "grain", "plain"],
      status: ["pending", "running", "done", "error"],
      size: ["md", "sm", "lg"],
    },
    except: [
      {
        when: { variant: ["grain", "plain"], status: ["done", "error"] },
        why: "The variant is what stands there while the picture is made.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the picture if it opens, then to its buttons." },
    { keys: "Arrow keys", action: "Choose another one in a group with a choice." },
  ],
  accessibility:
    "It says once that a picture is being made and once that it is there, never the numbers between; a group says it once for all. alt is what the picture shows, and the prompt is only its description. When a button goes because it was pressed, the focus stays with the picture. The buttons are always there, not only under a mouse.",
  motion:
    "The clouds and points move only while the picture is made and on the screen, by CSS alone. The finished one sharpens in 400 ms. With reduced motion nothing moves, and the picture is simply there.",
  size: {
    limit: 5600,
    why: "It is a picture with its waiting, its failure, its versions and its buttons.",
  },
  variables: [
    {
      name: "--glowyx-generated-image-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner.",
    },
    {
      name: "--glowyx-generated-image-width",
      default: "20rem",
      description: "The most width.",
    },
  ],
} as const satisfies Item;
