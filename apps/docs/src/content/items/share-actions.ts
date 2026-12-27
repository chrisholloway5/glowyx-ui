import type {
  ShareActionOwnProps,
  ShareActionsOwnProps,
  ShareService,
  UseShareReturn,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const group: PropDocs<ShareActionsOwnProps> = {
  url: {
    type: "string",
    default: "the page's own",
    description:
      "The address to pass on. Without one it is the page's canonical address, or else the one it has, without its query.",
  },
  title: {
    type: "string",
    default: "the page's title",
    description: "The subject of the email, and what the device's sheet shows.",
  },
  text: {
    type: "string",
    description: "A sentence that goes with it, into the email and the sheet.",
  },
  actions: {
    type: 'readonly ("device" | "copy" | "email" | "print" | ShareService)[]',
    default: '["device", "copy", "email"]',
    description:
      "What is offered, in this order. Of the device's sheet and the copy, a row shows one: the sheet, which can copy too, under a finger, and else the copy.",
  },
  layout: {
    type: '"row" | "column"',
    default: '"row"',
    description:
      "Beside each other or below each other. For a menu that one button opens, take a `ShareMenu`.",
  },
  show: {
    type: '"icons" | "text"',
    default: '"icons"',
    description:
      "Icons with tooltips, or icons with words. The rows of a `ShareMenu` always have words, so there it is about the button that opens it.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"sm"',
    description: "The height, 32 or 40px. Under a finger both are 44px.",
  },
  labels: {
    type: "Partial<ShareActionsLabels>",
    default: "in English",
    description:
      "Your own words: group, share, more, copy, copied, notCopied, email, print and newTab.",
  },
  onShare: {
    type: "(id: string) => void",
    description:
      "Called with the action's id once the page is passed on, and for a link when it is pressed. A sheet that was closed calls nobody.",
  },
  children: {
    type: "ReactNode",
    description: "`ShareAction`s in an arrangement of your own, in place of `actions`.",
  },
};

const action: PropDocs<ShareActionOwnProps> = {
  action: {
    type: '"device" | "copy" | "email" | "print" | ShareService',
    required: true,
    description:
      '`"device"` opens the browser\'s own share sheet, or copies the address where there is none.',
  },
};

const service: PropDocs<ShareService> = {
  id: { type: "string", required: true, description: "What `onShare` is called with." },
  label: {
    type: "string",
    required: true,
    description: "What a press does, with its verb: “Post on Harbour Social”.",
  },
  icon: { type: "ReactNode", required: true, description: "A picture of 16px, such as an svg." },
  href: {
    type: "(url: string, title: string) => string",
    required: true,
    description:
      "Its address for a page. Both come as they are, so encode them. An https address opens in a new tab.",
  },
};

const hook: PropDocs<UseShareReturn> = {
  canShare: {
    type: "boolean",
    description:
      "Whether the browser has a share sheet. `false` on a server and until the page is hydrated.",
  },
  share: {
    type: "(content?, { near }?) => Promise<ShareOutcome>",
    description:
      'Opens the sheet, or copies the address where there is none. Answers with `"shared"`, `"copied"`, `"closed"` or `"failed"`, and never rejects.',
  },
  copy: {
    type: "(content?, { near }?) => Promise<boolean>",
    description: "Copies the address. Answers with `true` once it is on the clipboard.",
  },
  status: {
    type: '"idle" | "copying" | "copied" | "failed"',
    description: "How the last copy went, for two seconds.",
  },
  copied: { type: "boolean", description: 'Short for `status === "copied"`.' },
};

export default {
  kind: "component",
  id: "share-actions",
  title: "Share Actions",
  description:
    "Passes a page on: a copy of its address, the device's own share sheet, email or print.",
  category: "forms",
  keywords: [
    "share buttons",
    "copy link",
    "web share",
    "navigator.share",
    "social links",
    "send by email",
    "print page",
  ],
  needs: ["share-menu"],
  imports: ["ShareActions"],
  usage: `<ShareActions
  url="https://kelpworth.example/guides/tides"
  title="How to read the tide"
/>`,
  examples: [
    "share-actions-row",
    "share-actions-column",
    "share-actions-menu",
    "share-actions-custom",
    "share-actions-own-button",
  ],
  exampleTitles: {
    "share-actions-row": "Under an article",
    "share-actions-column": "Beside the text",
    "share-actions-menu": "In a card",
    "share-actions-custom": "With a service of your own",
    "share-actions-own-button": "From a button of your own",
  },
  panel: {
    example: "share-actions-row",
    controls: { ShareActions: { text: false, children: false } },
  },
  notes: [
    {
      id: "nobody-hears",
      title: "Nobody hears of your readers",
      text: "Many share bars load a script from every network, which follows people before they press anything. This one asks nothing of anybody: a network hears of a reader when they press its link. No network is built in, as their marks belong to them and their addresses come and go. One of your choice takes a neutral icon and an address.",
      // biome-ignore lint/suspicious/noTemplateCurlyInString: it is source code to show
      code: 'const harbour = {\n  id: "harbour-social",\n  label: "Post on Harbour Social",\n  icon: <MessagesSquare aria-hidden="true" />,\n  href: (url, title) =>\n    `https://harbour-social.example/new?${new URLSearchParams({ link: url, text: title })}`,\n};\n\n<ShareActions actions={["copy", harbour, "email"]} />',
    },
    {
      id: "address",
      title: "Which address goes out",
      text: "Give `url` in a page that a server draws: then the links are in its HTML and work without a script. Without it they get the page's canonical address once React is awake. Either way what a campaign adds, such as `utm_source` or `fbclid`, is left out, and the rest of a query stays. A `url` of yours keeps its hash, so that a chapter can be passed on.",
    },
    {
      id: "sheet",
      title: "The device's own sheet",
      text: "Phones have one, and some computers. Under a finger it takes the place of the copy, and the style sheet decides that, so nothing moves while the page loads. A person who closes the sheet has done nothing wrong, and nothing is said. Where it is refused, as in many frames, the address is copied instead.",
    },
    {
      id: "menu",
      title: "In a menu",
      text: "A `ShareMenu` is one button with the same ways behind it, for a card or the head of a page where a row has no room. It takes the same props but for `layout`. It has a file of its own, so a page with a row of buttons doesn't load a menu.",
      code: '<ShareMenu actions={["device", "copy", "email", "print"]} />',
    },
    {
      id: "print",
      title: "On paper",
      text: "`print` prints the whole page in its light colours, after pictures that load late have arrived. The buttons themselves aren't on the paper. To print one part of a page, take a Print Area.",
    },
    {
      id: "hook",
      title: "A button of your own",
      text: "`useShare` is what the buttons do, without their looks. Call `share` in the press itself, or the browser refuses. It can be handed other content at the call: the address of a passage that is marked, or of one row of many.",
      // biome-ignore lint/suspicious/noTemplateCurlyInString: it is source code to show
      code: "const { share } = useShare();\n\n<Button onClick={() => share({ url: `#${id}`, title: heading })}>Share this step</Button>",
    },
  ],
  props: [
    { component: "ShareActions", rows: group, inherits: partsNote },
    {
      component: "ShareAction",
      rows: action,
      inherits: {
        text: "Also takes any attribute of its button or its link. See",
        label: "HTML's global attributes",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes",
      },
    },
    { component: "ShareService", rows: service },
    { component: "useShare", rows: hook },
  ],
  variants: {
    axes: { layout: ["row", "column", "menu"], show: ["icons", "text"], size: ["sm", "md"] },
  },
  keyboard: [
    { keys: "Tab", action: "To each button in turn, and shows its tooltip." },
    { keys: "Enter", action: "Does what the button says, or opens the menu." },
    { keys: "Space", action: "The same, on all but links." },
    { keys: "Arrow keys", action: "In the menu, to the next row." },
    { keys: "Escape", action: "Closes the menu, and the focus goes back to its button." },
  ],
  accessibility:
    "The buttons are a group called “Share this page”, and each says what it does with a verb. “Link copied” is said once, politely, and shown for two seconds as a tick; “Not copied” as a cross. Email and services are links, and one that opens a new tab says so in its name. A ShareMenu is one button and a Menu, whose rows can be reached by their first letters.",
} as const satisfies Item;
