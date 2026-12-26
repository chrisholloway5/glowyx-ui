import type {
  AppStoreButtonLabels,
  AppStoreButtonOwnProps,
  AppStoreButtonProps,
  AppStoreButtonsOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<AppStoreButtonOwnProps> = {
  title: { type: "string", description: 'The large line, such as "Android".' },
  label: { type: "string", default: '"Get it for"', description: "The small line above it." },
  platform: {
    type: '"phone" | "tablet" | "desktop" | "web" | "terminal"',
    default: '"phone"',
    description: "Chooses the icon.",
  },
  icon: {
    type: "ReactNode",
    description: "An icon of your own instead of the platform's. null leaves it out.",
  },
  variant: {
    type: '"solid" | "outline" | "soft"',
    default: '"solid"',
    description: "How much it stands out.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "At least 36, 44 or 52px high. Long words make it higher.",
  },
  badge: { type: "string", description: 'A short mark after the words, such as "Beta".' },
  qr: {
    type: "ReactNode",
    description:
      "A QR code with the same address. On a computer the button then opens it, with the link beside it.",
  },
  newTab: {
    type: "boolean",
    description:
      'Opens the link in a new tab, and says so. Default false, or true with target="_blank".',
  },
  system: {
    type: "AppStoreSystem | readonly AppStoreSystem[]",
    description:
      'What it is for: "ios", "android", "macos", "windows" or "linux". AppStoreButtons puts it first there.',
  },
  labels: {
    type: "Partial<AppStoreButtonLabels>",
    description: "The other words, for another language. They are listed below.",
  },
  children: {
    type: "ReactNode",
    description:
      "An official badge instead of our look. It gets the clear space round it, and names the link.",
  },
};

const props = {
  href: {
    type: "string",
    description:
      'Where the app is to be had. Without it the button is a text that says "Coming soon".',
  },
  ...ownProps,
  render: renderRow,
} satisfies Partial<PropDocs<AppStoreButtonProps>>;

const labels: PropDocs<AppStoreButtonLabels> = {
  comingSoon: {
    type: "string",
    default: '"Coming soon"',
    description: "The small line when there is no address yet.",
  },
  newTab: {
    type: "string",
    default: '"opens in a new tab"',
    description: "What a screen reader adds to a link that opens a new tab.",
  },
  scan: {
    type: "string",
    default: '"Point the camera of your phone at the code to open the page."',
    description: "Below the code.",
  },
  open: {
    type: "string",
    default: '"Open the page here"',
    description: "The link beside the code.",
  },
};

const row: PropDocs<AppStoreButtonsOwnProps> = {
  suggest: {
    type: "boolean",
    default: "false",
    description:
      "Puts the buttons for the visitor's system first, once the page has woken up. It never hides one.",
  },
};

export default {
  kind: "component",
  id: "app-store-button",
  title: "App Store Button",
  description: "Leads to your app for a phone or a computer, in a neutral look of its own.",
  category: "commerce",
  keywords: ["download app", "mobile app", "app badge", "get the app", "qr code", "store badge"],
  imports: ["AppStoreButton"],
  usage: '<AppStoreButton href="https://example.com/android" title="Android" />',
  examples: [
    "app-store-button-basic",
    "app-store-button-with-a-code",
    "app-store-button-suggested",
    "app-store-button-your-badge",
  ],
  exampleTitles: {
    "app-store-button-with-a-code": "Scan it with the phone",
    "app-store-button-suggested": "The visitor's system first",
    "app-store-button-your-badge": "An official badge",
  },
  notes: [
    {
      id: "badges",
      title: "The shops' own badges",
      text: "They are trademarks, and each owner has rules for size, colour and clear space. None is in this library. Download the badge from its owner and pass it as `children`: it stands in a box with room round it, unchanged, and its `alt` names the link.",
      code: '<AppStoreButton href="https://example.com/app" title="Android">\n  <img src="/badges/shop.svg" alt="Get it in the shop" width={150} height={44} />\n</AppStoreButton>',
    },
    {
      id: "code",
      title: "When the code shows",
      text: "The code opens where the window is at least 48rem wide and there is a mouse. A phone, a tablet and a server's page have the plain link. Any picture will do as a code. `encodeQr` in this library makes one without asking a server.",
    },
    {
      id: "suggest",
      title: "What suggest knows",
      text: "It goes by what the browser says about itself. That can be wrong, and people often send a link from one device to another, so every button stays. The order changes once, before anybody has moved the focus into the row.",
    },
    {
      id: "soon",
      title: "An app that isn't there yet",
      text: "Leave `href` out. Nobody can press the text then, and a screen reader doesn't call it a link.",
      code: '<AppStoreButton title="Windows" platform="desktop" />',
    },
  ],
  props: [
    {
      component: "AppStoreButton",
      rows: props,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any attribute of a link, such as target. More on render in",
      },
    },
    { component: "AppStoreButtons", rows: row },
    { component: "AppStoreButtonLabels", rows: labels },
  ],
  variants: {
    axes: {
      variant: ["solid", "outline", "soft"],
      platform: ["phone", "tablet", "desktop", "web", "terminal"],
      size: ["sm", "md", "lg"],
      state: ["default", "coming soon"],
    },
    except: [
      {
        when: { variant: ["outline", "soft"], state: ["coming soon"] },
        why: "Without an address every variant has the same dashed line, so that none looks like something to press.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter", action: "Follows the link." },
    { keys: "Enter or Space", action: "With a QR code on a computer: opens the code." },
    { keys: "Escape", action: "Closes the code and goes back to the button." },
  ],
  accessibility:
    "It is one link, named by both lines: “Get it for Android”. The icon is hidden. With a QR code on a computer it is a button that opens a dialog. The dialog has the same name, says in words what to do with the code, and holds the link for everybody who can't scan. A link to a new tab says so.",
  motion: "Only the colour changes, for 150 ms. With reduced motion it changes at once.",
  variables: [
    {
      name: "--glowyx-app-store-button-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner.",
    },
    {
      name: "--glowyx-app-store-button-height",
      default: "2.75rem",
      description: "The least height.",
    },
    {
      name: "--glowyx-app-store-button-gap",
      default: "0.75rem",
      description: "The space between the buttons of a group.",
      part: "app-store-buttons",
    },
  ],
} as const satisfies Item;
