import type {
  RegionPickerContentOwnProps,
  RegionPickerLabels,
  RegionPickerNoticeLabels,
  RegionPickerNoticeOwnProps,
  RegionPickerOwnProps,
  RegionPickerRegion,
  RegionPickerTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<RegionPickerOwnProps> = {
  regions: {
    type: "readonly RegionPickerRegion[]",
    description: "Where you deliver, with what can be read and paid with there.",
  },
  value: {
    type: "{ country, language, currency }",
    description: 'What is set, when you keep it yourself: `{ country: "CH", language: "en", … }`.',
  },
  defaultValue: {
    type: "{ country, language, currency }",
    description: "What is set at first. Default: the first region with its usual ones.",
  },
  onValueChange: {
    type: "(value) => void | Promise<unknown>",
    description:
      "Runs once with all three when somebody saves. Return a promise, and it stays open until that settles. When it is rejected, it says so and nothing is lost.",
  },
  fields: {
    type: '("country" | "language" | "currency")[]',
    default: "all three",
    description:
      "Which can be set. A language or a currency alone opens as a list that applies at once, without Save.",
  },
  first: {
    type: "string[]",
    description: "The likely countries, on top of the list.",
  },
  variant: {
    type: '"popover" | "dialog" | "inline"',
    default: '"popover"',
    description: "It opens beside its button or as a dialog, or it stands in the page.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The height of the button and the fields: 32 or 40px.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the page, for the names of countries and currencies. Default: the visitor's.",
  },
  open: { type: "boolean", description: "Whether it is open, when you keep that yourself." },
  defaultOpen: { type: "boolean", default: "false", description: "Whether it is open at first." },
  onOpenChange: { type: "(open: boolean) => void", description: "Runs when it opens or closes." },
  labels: {
    type: "Partial<RegionPickerLabels>",
    description: "The words, for another language. They are listed below.",
  },
  children: {
    type: "ReactNode",
    description:
      "The parts, to give them classes or a look. Default: a RegionPickerTrigger and a RegionPickerContent.",
  },
};

const region: PropDocs<RegionPickerRegion> = {
  country: {
    type: "string",
    description: 'Two letters, "CH". One may come twice, with another language or address.',
  },
  languages: {
    type: "readonly string[]",
    description: 'What can be read there, the usual one first: `["de", "fr", "it", "en"]`.',
  },
  currencies: {
    type: "readonly string[]",
    description: 'What can be paid with there, the usual one first: `["CHF", "EUR"]`.',
  },
  href: {
    type: "string",
    description: "The address of its own shop. With one, the picker is a list of links.",
  },
};

const trigger: PropDocs<RegionPickerTriggerOwnProps> = {
  show: {
    type: '"name" | "code" | "icon"',
    default: '"name"',
    description: 'The names, the codes as in "DE · EUR", or a globe alone.',
  },
};

const content: PropDocs<RegionPickerContentOwnProps> = {
  children: {
    type: "ReactNode",
    description: "What stands above the fields, such as a sentence on what goes where.",
  },
};

const notice: PropDocs<RegionPickerNoticeOwnProps> = {
  suggested: {
    type: "{ country, language, currency } | null",
    description: "What you guess, such as from the visitor's address. null shows nothing.",
  },
  onAccept: {
    type: "(value) => void",
    description: "Runs when somebody says yes. Nothing changes before that.",
  },
  onDismiss: { type: "() => void", description: "Runs when somebody closes it." },
  href: {
    type: "string",
    description: "The address of the suggested shop. The button is a link then.",
  },
  rememberAs: {
    type: "string",
    description: "Remembers a no under this name in the browser, for the next visits too.",
  },
  open: { type: "boolean", description: "Whether it shows, when you keep that yourself." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the names. Default: the visitor's.",
  },
  labels: {
    type: "Partial<RegionPickerNoticeLabels>",
    description: "The words, best in the language you suggest. They are listed below.",
  },
};

const labels: PropDocs<RegionPickerLabels> = {
  title: {
    type: "string",
    description:
      'What is set here, for the button and what opens. Default "Region", or the one field\'s name.',
  },
  country: { type: "string", description: 'Default "Deliver to".' },
  language: { type: "string", description: 'Default "Language".' },
  currency: { type: "string", description: 'Default "Currency".' },
  save: { type: "string", description: 'Default "Save".' },
  unsaved: {
    type: "string",
    description: 'Beside Save, when it stands in the page. Default "Not saved yet".',
  },
  failed: { type: "string", description: 'Default "That wasn\'t saved. Try again."' },
  languageChanged: {
    type: "(language, names) => string",
    description:
      'When the new country doesn\'t have the language. Default "Language is now German.", and `names` has all three.',
  },
  currencyChanged: {
    type: "(currency, names) => string",
    description: 'When it can\'t be paid with there. Default "Currency is now Swiss Franc."',
  },
  search: { type: "string", description: 'Over many links. Default "Find a country".' },
  empty: { type: "string", description: 'Default "No country found".' },
};

const noticeLabels: PropDocs<RegionPickerNoticeLabels> = {
  text: {
    type: "({ country, language, currency }) => string",
    description: 'Default "Suggested for you: Germany, English, Euro".',
  },
  accept: {
    type: "({ country, language, currency }) => string",
    description: 'Default "Switch to Germany".',
  },
  dismiss: { type: "string", description: 'The name of the cross. Default "Stay here".' },
  region: { type: "string", description: 'Its name as a landmark. Default "Suggested region".' },
};

export default {
  kind: "component",
  id: "region-picker",
  title: "Region Picker",
  description: "Sets the country to deliver to, the language and the currency in one place.",
  category: "commerce",
  keywords: [
    "country selector",
    "currency switcher",
    "store switcher",
    "locale",
    "shipping country",
    "international",
  ],
  imports: ["RegionPicker"],
  usage:
    '<RegionPicker\n  regions={[\n    { country: "DE", languages: ["de", "en"], currencies: ["EUR"] },\n    { country: "CH", languages: ["de", "fr", "it", "en"], currencies: ["CHF", "EUR"] },\n    { country: "GB", languages: ["en"], currencies: ["GBP"] },\n  ]}\n  defaultValue={{ country: "CH", language: "en", currency: "CHF" }}\n/>',
  examples: [
    "region-picker-basic",
    "region-picker-notice",
    "region-picker-currency",
    "region-picker-links",
  ],
  exampleTitles: {
    "region-picker-basic": "In a footer",
    "region-picker-notice": "Offering another region",
    "region-picker-currency": "The currency alone",
    "region-picker-links": "A shop for each region",
  },
  notes: [
    {
      id: "three",
      title: "Three things, not one",
      text: "Somebody may live in Switzerland, read English and pay in euros. So the three are set each for itself. When the country changes, language and currency stay if it has them. If not, its usual ones are taken, and a line says so. What somebody chose comes back with a country that has it.",
    },
    {
      id: "saving",
      title: "Saved together",
      text: "Each change could load your shop again, so nothing happens until Save. Return a promise from `onValueChange` while your server works: until then it stays open and can't be changed, and let the promise fail after some seconds rather than never. Closing without saving forgets what was chosen.",
    },
    {
      id: "links",
      title: "A shop for each region",
      text: "When each region has an address, give it as `href`. The picker is then a list of real links, which open in a new tab and which search engines follow. `onValueChange` runs before the browser goes there, for a cookie of yours.",
    },
    {
      id: "notice",
      title: "Offer, don't send away",
      text: "Being sent to another shop by one's address loses the page and the cart. `RegionPickerNotice` offers the change in a line, and waits. Put it first in the page, and pass `rememberAs` so that a no holds.",
    },
    {
      id: "flags",
      title: "Why there are no flags",
      text: "A flag is a country's, not a language's, and Windows shows letters in place of the emojis. Each language stands there in its own words instead, so that whoever can't read the page finds theirs.",
    },
  ],
  props: [
    { component: "RegionPicker", rows: props },
    { component: "RegionPickerRegion", rows: region },
    {
      component: "RegionPickerTrigger",
      rows: trigger,
      inherits: {
        text: "Also takes the props of a button, such as variant and disabled. See",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
    { component: "RegionPickerContent", rows: content, inherits: partsNote },
    { component: "RegionPickerNotice", rows: notice, inherits: partsNote },
    { component: "RegionPickerLabels", rows: labels },
    { component: "RegionPickerNoticeLabels", rows: noticeLabels },
  ],
  variants: {
    axes: {
      // While it is closed, a dialog looks like a popover.
      variant: ["popover", "inline"],
      show: ["name", "code", "icon"],
      size: ["md", "sm"],
    },
    except: [
      {
        when: { variant: ["inline"], show: ["code", "icon"] },
        why: "It stands in the page and has no button.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter or Space", action: "Opens it, and saves on the button." },
    { keys: "Tab", action: "Moves through the fields to Save." },
    {
      keys: "Down Arrow or Up Arrow",
      action: "Move through a list. Typing finds an entry by its name or its code.",
    },
    { keys: "Escape", action: "Closes it, and forgets what wasn't saved." },
  ],
  accessibility:
    "The button's name has what is set, “Region: Germany, English, Euro”, with the codes left to the eyes. Each language carries its own `lang`, so that it is pronounced right. When another country changes the language or the currency, that is said politely and stays there to read. The notice is a landmark in the page and takes no focus.",
  size: {
    limit: 4800,
    why: "It has five looks in one: three fields with Save, one short list, links with a search, the button, and the notice. It also remembers what somebody chose while they try another country, and stays as it is while it saves.",
  },
} as const satisfies Item;
