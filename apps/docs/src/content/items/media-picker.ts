import type {
  MediaAsset,
  MediaFolder,
  MediaPickerBrowserOwnProps,
  MediaPickerContentOwnProps,
  MediaPickerLabels,
  MediaPickerOwnProps,
  MediaPickerTriggerProps,
  MediaUploadTask,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const library: PropDocs<MediaPickerBrowserOwnProps> = {
  assets: {
    type: "MediaAsset[]",
    description:
      'The files to choose from. Required. With mode="server" those that your server has found.',
  },
  value: {
    type: "string | null, string[]",
    description:
      "The id of the chosen file, or a list of ids with multiple. Use with onValueChange.",
  },
  defaultValue: {
    type: "string | null, string[]",
    default: "null, []",
    description: "What is chosen at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value, assets: MediaAsset[]) => void",
    description: "Runs with the ids, and with the files themselves as far as they are known.",
  },
  multiple: {
    type: "boolean",
    default: "false",
    description: "Whether several can be chosen. They keep the order in which they were chosen.",
  },
  max: {
    type: "number",
    description: "The most that can be chosen, with multiple.",
  },
  known: {
    type: "MediaAsset[]",
    description: "Chosen files that aren't in assets, as when a server gives one page at a time.",
  },
  kinds: {
    type: '("image" | "video" | "audio" | "file")[]',
    default: "all that are there",
    description:
      'The only kinds that can be chosen and uploaded. Name them with mode="server", which shows a choice of kinds only then.',
  },
  folders: {
    type: "MediaFolder[]",
    description:
      "The folders, as a list at the side, or as a select where there is no room for it.",
  },
  mode: {
    type: '"client" | "server"',
    default: '"client"',
    description:
      "client searches and filters assets here. server draws them as they are, and your server does that.",
  },
  query: { type: "string", description: "What is searched for, when you control it." },
  onQueryChange: {
    type: "(query: string) => void",
    description: 'Runs with another search: at each letter, or after a pause with mode="server".',
  },
  kind: {
    type: '"all" | "image" | "video" | "audio" | "file"',
    default: '"all"',
    description: "The kind that is shown. With this prop you control it.",
  },
  onKindChange: { type: "(kind) => void", description: "Runs with another kind." },
  folder: {
    type: "string | null",
    default: "null",
    description:
      "The id of the folder that is shown, or null for all. With this prop you control it.",
  },
  onFolderChange: {
    type: "(folder: string | null) => void",
    description: "Runs with another folder.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "While files are fetched: grey tiles, or the files that are there, dimmed.",
  },
  error: {
    type: "ReactNode",
    description: "What went wrong while they were fetched: true, or a sentence for people.",
  },
  onRetry: { type: "() => void", description: "Adds a button to try again beside the error." },
  hasMore: {
    type: "boolean",
    default: "false",
    description: "Whether your server has more files.",
  },
  onLoadMore: {
    type: "({ signal }) => Promise<unknown>",
    description: "Fetches more as people come near the end, and settles once they are in assets.",
  },
  total: {
    type: "number",
    description: 'How many the search and the filters find in all, with mode="server".',
  },
  onUpload: {
    type: "(task: MediaUploadTask) => Promise<MediaAsset>",
    description:
      "Uploads one file and gives the new asset, which is chosen at once, unless only one is wanted and people have chosen another in the meantime. When it rejects, the file can be tried again. Without it nothing can be uploaded.",
  },
  accept: {
    type: "string",
    default: "what fits the kinds",
    description: 'What can be uploaded, as an input\'s accept says it: "image/*,.pdf".',
  },
  maxSize: {
    type: "number",
    description: "The most bytes that an upload may have: 10_000_000 is 10 MB.",
  },
  layout: {
    type: '"grid" | "list"',
    default: '"grid"',
    description: "Tiles beside each other, or rows with the facts of each file.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "How large the tiles, the rows and the controls are.",
  },
  details: {
    type: "boolean",
    default: "true",
    description:
      "Whether the facts of the file that people are on are shown. In a narrow place a button opens them.",
  },
  renderPicture: {
    type: "(asset: MediaAsset, place) => ReactNode",
    description:
      'Draws the picture of a file, such as your framework\'s image. place is "tile" or "details". For undefined it draws its own.',
  },
  renderDetails: {
    type: "(asset: MediaAsset) => ReactNode",
    description: "What stands below the facts, such as a field for the description.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "How sizes and times are written.",
  },
  labels: {
    type: "Partial<MediaPickerLabels>",
    description: "The words, for another language. See the table below.",
  },
};

const root: PropDocs<Omit<MediaPickerOwnProps, keyof MediaPickerBrowserOwnProps>> = {
  children: { type: "ReactNode", description: "A MediaPickerTrigger and a MediaPickerContent." },
  open: { type: "boolean", description: "Whether the window is open, when you control it." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it is open at the start.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Runs when it opens or closes.",
  },
  name: {
    type: "string",
    description:
      "The name in the form's data, which has one entry for each id. The name of a Field comes first.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: {
    type: "boolean",
    default: "false",
    description: "The form isn't sent until something is chosen.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes the button out of use." },
};

const content: PropDocs<MediaPickerContentOwnProps> = {
  title: { type: "ReactNode", default: '"Choose media"', description: "The title of the window." },
  description: { type: "ReactNode", description: "A line below the title." },
};

const trigger: PropDocs<Pick<MediaPickerTriggerProps, "children" | "render" | "disabled">> = {
  children: {
    type: "ReactNode",
    default: "labels.trigger",
    description: "The words on the button, such as Replace once there is a file.",
  },
  render: {
    type: "ReactElement",
    default: '<Button variant="outline" />',
    description: "The button itself, or another in its place.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Turns off the button alone. What is chosen is still sent with a form.",
  },
};

const asset: PropDocs<MediaAsset> = {
  id: {
    type: "string",
    description: "Tells the files apart, and is what the value holds. Required.",
  },
  src: { type: "string", description: "Its address. Required." },
  name: { type: "string", description: "Its name with the ending. Required." },
  kind: {
    type: '"image" | "video" | "audio" | "file"',
    default: "from type or name",
    description: "What it is.",
  },
  type: { type: "string", description: "Its MIME type." },
  alt: {
    type: "string",
    description: "What the picture shows. It is searched too, and read after the name.",
  },
  width: { type: "number", description: "In px." },
  height: { type: "number", description: "In px." },
  duration: { type: "number", description: "How long it plays, in seconds." },
  bytes: { type: "number", description: "Its size in bytes." },
  preview: {
    type: "string",
    default: "src for a picture",
    description: "The address of a small picture of it. All else without one gets an icon.",
  },
  folder: { type: "string", description: "The id of the folder that it is in." },
};

const folder: PropDocs<MediaFolder> = {
  id: { type: "string", description: "Tells the folders apart. Required." },
  name: { type: "string", description: "Its name. Required." },
  count: { type: "number", description: "How many files are in it." },
};

const task: PropDocs<MediaUploadTask> = {
  file: { type: "File", description: "The file to upload." },
  signal: {
    type: "AbortSignal",
    description: "Stops the upload when somebody cancels it or the picker goes. Hand it on.",
  },
  onProgress: {
    type: "(percent: number) => void",
    description: "Tells how much has arrived, from 0 to 100.",
  },
};

const labels: PropDocs<MediaPickerLabels> = {
  trigger: { type: "string", default: '"Choose media"', description: "On the button." },
  title: { type: "string", default: '"Choose media"', description: "The title of the window." },
  search: { type: "string", default: '"Search media"', description: "The search." },
  clearSearch: { type: "string", default: '"Clear search"', description: "The cross in it." },
  found: {
    type: "(count: number) => string",
    default: '"12 results"',
    description: "Said once people stop typing.",
  },
  folders: { type: "string", default: '"Folders"', description: "The name of the folders." },
  allFolders: { type: "string", default: '"All folders"', description: "The first of them." },
  kinds: { type: "string", default: '"Kind of file"', description: "The name of the kinds." },
  kind: {
    type: "(kind) => string",
    default: '"All", "Pictures", "Videos", "Audio", "Files"',
    description: "A kind in the choice.",
  },
  oneOf: {
    type: "(kind) => string",
    default: '"Picture", "Video", "Audio", "File"',
    description: "The kind of one file.",
  },
  upload: { type: "string", default: '"Upload"', description: "The button that uploads." },
  uploads: {
    type: "string",
    default: '"Uploads"',
    description: "The name of the list of uploads.",
  },
  uploaded: {
    type: "(name: string) => string",
    default: '"harbour.jpg uploaded"',
    description: "Said once a file has arrived.",
  },
  cancelUpload: {
    type: "(name: string) => string",
    default: '"Cancel the upload of harbour.jpg"',
    description: "The cross beside a file on its way.",
  },
  waiting: {
    type: "string",
    default: '"Waiting"',
    description: "Beside a file that waits for its turn.",
  },
  release: {
    type: "string",
    default: '"Let go to upload"',
    description: "While files are held above it.",
  },
  wrongType: {
    type: "string",
    default: '"This type of file can\'t be added here"',
    description: "While files are held above it that don't fit.",
  },
  refused: {
    type: "(name, problem, maxSize) => string",
    default: '"film.mov is too large. The limit is 10 MB."',
    description: "Why a file wasn't taken.",
  },
  moreRefused: {
    type: "(count: number) => string",
    default: '"7 more files were not added."',
    description: "After the first of them.",
  },
  list: {
    type: "string",
    default: '"Media"',
    description: "The name of the files to choose from.",
  },
  loading: { type: "string", default: '"Loading media"', description: "While files are fetched." },
  chosen: {
    type: "(count, max) => string",
    default: '"3 chosen", "3 of 6 chosen", "Nothing chosen"',
    description: "How many are chosen.",
  },
  full: {
    type: "(max: number) => string",
    default: '"6 of 6 chosen. Take one away to choose another."',
    description: "Once no more may be chosen.",
  },
  onlyChosen: {
    type: "string",
    default: '"Show chosen"',
    description: "The button that leaves out all others.",
  },
  clear: { type: "string", default: '"Clear"', description: "The button that takes all away." },
  missing: {
    type: "(count: number) => string",
    default: '"1 chosen file is no longer there."',
    description: "Chosen files that the library no longer has.",
  },
  dropMissing: {
    type: "(count: number) => string",
    default: '"Take it away", "Take them away"',
    description: "The button beside it.",
  },
  details: { type: "string", default: '"Details"', description: "The name of the facts." },
  detailsHint: {
    type: "string",
    default: '"Choose a file to see more of it."',
    description: "In their place while there is no file.",
  },
  dimensions: { type: "string", default: '"Size"', description: "The width and the height." },
  duration: { type: "string", default: '"Length"', description: "How long it plays." },
  bytes: { type: "string", default: '"File size"', description: "How many bytes it has." },
  alt: { type: "string", default: '"Description"', description: "What the picture shows." },
  empty: { type: "string", default: '"No media yet"', description: "Without any files." },
  emptyHint: {
    type: "string",
    default: '"Upload a file, or drop it here."',
    description: "Below it, where files can be uploaded.",
  },
  none: {
    type: "string",
    default: '"Nothing found"',
    description: "When the search or a filter leaves none.",
  },
  noneHint: {
    type: "string",
    default: '"Try another word, or look at everything."',
    description: "Below it.",
  },
  showAll: {
    type: "string",
    default: '"Show everything"',
    description: "The button that ends the search and the filters.",
  },
  failed: { type: "string", default: '"The media didn\'t load"', description: "With an error." },
  retry: { type: "string", default: '"Try again"', description: "The button beside it." },
  cancel: {
    type: "string",
    default: '"Cancel"',
    description: "Closes the window without a change.",
  },
  use: {
    type: "(count: number) => string",
    default: '"Use", "Use 3 files", "Use none"',
    description: "Takes over what is chosen, and closes the window.",
  },
  more: {
    type: "Partial<LoadMoreLabels>",
    default: "{}",
    description: "The words below the files when there are more, as Load More has them.",
  },
  item: {
    type: "Partial<FileItemLabels>",
    default: "{}",
    description: "The words of a file on its way, as File Item has them.",
  },
};

export default {
  kind: "component",
  id: "media-picker",
  title: "Media Picker",
  description: "Chooses pictures and other files from a library, with search, folders and uploads.",
  category: "media",
  keywords: ["media library", "asset manager", "image picker", "gallery", "photos", "attachments"],
  imports: ["MediaPicker", "MediaPickerContent", "MediaPickerTrigger"],
  usage: `const files = [
  { id: "17", name: "harbour.jpg", src: "/media/harbour.jpg", alt: "Boats at the quay" },
  { id: "18", name: "menu.pdf", src: "/media/menu.pdf" },
];

export function Cover() {
  return (
    <MediaPicker assets={files} name="cover">
      <MediaPickerTrigger />
      <MediaPickerContent />
    </MediaPicker>
  );
}`,
  examples: [
    "media-picker-basic",
    "media-picker-several",
    "media-picker-page",
    "media-picker-server",
  ],
  exampleTitles: {
    "media-picker-several": "Several, in your order",
    "media-picker-page": "On a page, with folders and uploads",
    "media-picker-server": "Files on a server",
  },
  notes: [
    {
      id: "use",
      title: "Nothing changes until it is used",
      text: "In the window people choose, search and choose again, and what they have chosen stays, whatever the search shows. Only the button at the bottom hands it over. Escape, Cancel and a press outside leave the value as it was. Where only one is wanted, a double press or Enter on a file uses it at once. `MediaPickerBrowser` on a page has no such button: there each press counts.",
    },
    {
      id: "upload",
      title: "Uploads",
      text: "`onUpload` gets one file and returns a promise of its asset. Three are sent at the same time. They go on while the window is closed, and stop when the picker leaves the page. Put each new asset into your `assets` too: from then on it is there for as long as you have it. Your server has to check each file again: `accept` and `maxSize` are only a help for people.",
      code: 'async function upload({ file, signal }: MediaUploadTask): Promise<MediaAsset> {\n  const body = new FormData();\n  body.append("file", file);\n  const answer = await fetch("/api/media", { method: "POST", body, signal });\n  if (!answer.ok) throw new Error("The server refused it.");\n  return answer.json();\n}',
    },
    {
      id: "server",
      title: "A library on a server",
      text: 'With `mode="server"` the picker only asks: `onQueryChange` runs once people pause, and `assets` is what you have found. Chosen files are remembered from one search to the next. Those from before the page was loaded belong into `known`, or they are missing in `onValueChange` and Show chosen has only their ids.',
    },
    {
      id: "pictures",
      title: "Your own pictures",
      text: "Give small pictures as `preview`, or the tiles load the large ones. `renderPicture` draws them with the image of your framework. Write it outside of your component or keep it with `useCallback`: a new function draws all tiles again.",
    },
    {
      id: "gone",
      title: "Files that are gone",
      text: 'A chosen file that isn\'t in `assets` is named as missing, with a button that takes it away. With `mode="server"`, or while there are more files to load, nobody can know that, and nothing is said.',
    },
  ],
  props: [
    { component: "MediaPicker", rows: { ...root, ...library } },
    { component: "MediaPickerBrowser", rows: library, inherits: renderNote("div") },
    {
      component: "MediaPickerContent",
      rows: content,
      inherits: {
        text: "Also takes every prop, but for scroll, of",
        label: "Dialog",
        href: "/docs/components/dialog/",
      },
    },
    {
      component: "MediaPickerTrigger",
      rows: trigger,
      inherits: {
        text: "Takes every prop, also handle and payload, of",
        label: "Dialog",
        href: "/docs/components/dialog/",
      },
    },
    { component: "MediaAsset", rows: asset },
    { component: "MediaFolder", rows: folder },
    { component: "MediaUploadTask", rows: task },
    { component: "MediaPickerLabels", rows: labels },
  ],
  variants: {
    axes: {
      layout: ["grid", "list"],
      size: ["sm", "md", "lg"],
      choice: ["one", "several"],
      state: ["ready", "full", "loading", "empty", "nothing-found", "error"],
    },
    except: [
      {
        when: { choice: ["one"], state: ["full"] },
        why: "Where only one is wanted, the next takes its place.",
      },
      {
        when: { layout: ["list"], state: ["empty", "nothing-found", "error"] },
        why: "Without files there is nothing to lay out.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action:
        "Goes through the search and the filters, to the files as one stop, and to the buttons below.",
    },
    { keys: "Arrow keys", action: "Move from file to file, also up and down between the rows." },
    { keys: "Home or End", action: "Goes to the first or the last file of the row." },
    { keys: "Letters", action: "Go to the next file whose name begins with them." },
    { keys: "Space", action: "Chooses the file, or takes it away again with multiple." },
    {
      keys: "Shift+Space",
      action: "Chooses all files from the last one pressed up to this one, with multiple.",
    },
    { keys: "Enter", action: "Uses the file and closes the window. With multiple, as Space." },
    { keys: "Escape", action: "Empties the search, or closes the window without a change." },
  ],
  accessibility:
    "The files are a listbox, and each is read with its name, its kind and what the picture shows. The search says how many it has found once people stop typing. When no more may be chosen, the others are out of use but can still be reached, and a press says why. An upload is said once it has arrived. After the window closes, the focus is back on the button, and the label of a Field names it together with its own words.",
  motion:
    "The window fades and grows as every Dialog, and files that are being replaced fade in 150 ms. With reduced motion nothing moves.",
  size: {
    limit: 10_600,
    why: "A whole library behind one button: search, kinds and folders here or on a server, files as tiles or rows with runs and a limit, uploads that go on while the window is closed, the details of a file, three empty states and the words for all of it. The window and the page share every part of it.",
  },
  variables: [
    {
      name: "--glowyx-media-picker-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of a file's tile.",
      part: "media-picker-tile",
    },
    {
      name: "--glowyx-media-picker-picture-size",
      default: "2.5rem",
      description: "How large a picture is in the list.",
      part: "media-picker-picture",
    },
  ],
} as const satisfies Item;
