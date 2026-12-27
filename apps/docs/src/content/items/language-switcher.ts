import type {
  LanguageSwitcherLabels,
  LanguageSwitcherLanguage,
  LanguageSwitcherOwnProps,
  LanguageSwitcherProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const own: PropDocs<LanguageSwitcherOwnProps & Pick<LanguageSwitcherProps, "className">> = {
  languages: {
    type: "(string | LanguageSwitcherLanguage)[]",
    required: true,
    description:
      'The languages there are, in the order they are to have: codes such as "de" or "pt-BR", or more about each, as the second table says. With fewer than two it draws nothing.',
  },
  value: {
    type: "string",
    description:
      'The language of the page. It needs no entry of its own: "en-GB" marks "en", if there is nothing closer.',
  },
  defaultValue: {
    type: "string",
    description: "The one at first, when the switcher keeps the value by itself, as in a form.",
  },
  hrefFor: {
    type: "(code: string) => string",
    description:
      "Gives the address of this page in a language, which makes the entries links. It gets the code only: keep the path and what is asked for in the address yourself.",
  },
  onValueChange: {
    type: "(code: string) => void",
    description:
      "Called with the code that somebody chose. With links too, before the browser follows one: a place to keep the choice in a cookie.",
  },
  variant: {
    type: '"menu" | "inline" | "select"',
    default: '"menu"',
    description:
      "menu is a button with a globe that opens a list, inline puts two or three in a row, and select is a field for a form, which has no links.",
  },
  show: {
    type: '"name" | "code" | "icon"',
    default: '"name"',
    description:
      "What stands for a language outside of a list. The globe alone, with icon, is for the menu only.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The height, 32 or 40 px. In a row, the size of the letters.",
  },
  sort: {
    type: "boolean",
    default: "false",
    description:
      "Puts them in the order of their names, Latin letters first. The order is the same on a server and in every browser.",
  },
  suggest: {
    type: "boolean",
    default: "false",
    description:
      "Offers the language that the browser prefers, if there is one and the page isn't in it. It never goes there by itself.",
  },
  saveAs: {
    type: "string",
    default: "until the tab is closed",
    description: "The key under which a no to that offer is kept for good.",
  },
  name: { type: "string", description: "The name of the field in a form, for select." },
  disabled: { type: "boolean", default: "false", description: "Puts it out of use." },
  labels: {
    type: "Partial<LanguageSwitcherLabels>",
    description: "The words it writes itself, in the language of the page. See the last table.",
  },
  className: classNameRow,
};

const languageFields: PropDocs<LanguageSwitcherLanguage> = {
  code: {
    type: "string",
    required: true,
    description: 'The language as a tag, such as "de", "pt-BR" or "zh-Hant".',
  },
  name: {
    type: "string",
    default: "what it is called in itself",
    description: "Its name. The browser knows those of most languages.",
  },
  region: {
    type: "string",
    default: "the browser's words",
    description: 'The words for the region: "Latinoamérica" for "es-419".',
  },
  href: {
    type: "string",
    description:
      "The address of this page in the language. For a server component, which can't hand over a function such as hrefFor.",
  },
  suggestion: {
    type: "string",
    default: "the name",
    description:
      'What suggest says, in the language itself: "Diese Seite gibt es auch auf Deutsch".',
  },
};

const labelRows: PropDocs<LanguageSwitcherLabels> = {
  trigger: {
    type: "string",
    default: '"Language"',
    description: "What is switched. It names the button, the list and the field.",
  },
  search: {
    type: "string",
    default: '"Search"',
    description: "The search field, from thirteen languages on.",
  },
  empty: {
    type: "string",
    default: '"Nothing found"',
    description: "Shows when no language fits what was typed.",
  },
  results: {
    type: "(count: number) => string",
    default: '(count) => "5 results"',
    description: "What screen readers hear once people stop typing.",
  },
  dismiss: {
    type: "string",
    default: '"Close"',
    description: "The button that says no to the offer.",
  },
};

export default {
  kind: "component",
  id: "language-switcher",
  title: "Language Switcher",
  description: "Lets people read the same page in another language, each named in itself.",
  category: "navigation",
  keywords: [
    "locale switcher",
    "language picker",
    "language selector",
    "i18n",
    "translation",
    "globe menu",
  ],
  imports: ["LanguageSwitcher"],
  usage:
    '<LanguageSwitcher\n  value="en"\n  languages={[\n    { code: "en", href: "/en/tickets/" },\n    { code: "de", href: "/de/tickets/" },\n    { code: "pt-BR", href: "/pt-br/tickets/" },\n  ]}\n/>',
  examples: [
    "language-switcher-menu",
    "language-switcher-inline",
    "language-switcher-settings",
    "language-switcher-many",
    "language-switcher-suggest",
  ],
  exampleTitles: {
    "language-switcher-menu": "Links to eight languages",
    "language-switcher-inline": "Two in a footer",
    "language-switcher-settings": "A field in a form",
    "language-switcher-many": "Many languages and a search",
    "language-switcher-suggest": "A quiet offer",
  },
  notes: [
    {
      id: "links",
      title: "Give each language an address",
      text: "With `hrefFor`, or an `href` for each language, the entries are links. They open in a new tab, search engines follow them, and they work before the page has woken up: without a script a row of links stands where the button would be. Have them lead to the same page in the other language, not to the start.",
      // biome-ignore lint/suspicious/noTemplateCurlyInString: it is source code to show
      code: '<LanguageSwitcher\n  languages={["en", "de", "pt-BR"]}\n  value={language}\n  hrefFor={(code) => `/${code}${path}`}\n/>',
    },
    {
      id: "names",
      title: "Names, and no flags",
      text: 'Each language is named in itself, since that is the word its readers look for. The names come from the browser, and a `name` of your own wins. There are no flags: a flag stands for a country, and most languages are spoken in several. Where the region matters, give a code with one, and it is named too, as in "Português (Brasil)". A code that nobody knows shows as it is.',
    },
    {
      id: "offer",
      title: "Offer, don't send",
      text: "With `suggest`, somebody whose browser asks for German sees a quiet line under the switcher of a Danish page. It takes no room of the page and never goes anywhere by itself. A no holds until the tab is closed, or for good with `saveAs`, and so does any choice in the switcher. Write the `suggestion` of each language in that language.",
    },
  ],
  props: [
    {
      component: "LanguageSwitcher",
      rows: own,
      inherits: {
        text: "Also takes any attribute of a",
        label: "div",
        href: "https://developer.mozilla.org/docs/Web/HTML/Element/div",
      },
    },
    { component: "LanguageSwitcher language", rows: languageFields },
    { component: "LanguageSwitcher labels", rows: labelRows },
  ],
  picture: { example: "language-switcher-menu", press: "Language" },
  variants: {
    axes: {
      variant: ["menu", "inline", "select"],
      show: ["name", "code", "icon"],
      size: ["sm", "md"],
    },
    except: [
      {
        when: { variant: ["inline", "select"], show: ["icon"] },
        why: "A globe can stand for a list that opens, but not for one language of several.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter, Space, or Down", action: "On the button or the field: opens the list." },
    { keys: "Up and Down", action: "Move through the languages." },
    {
      keys: "Letters",
      action: "Go to the language whose name begins so, or into the search field if there is one.",
    },
    { keys: "Enter", action: "Chooses the marked language, or follows its link." },
    { keys: "Escape", action: "Closes the list and changes nothing. In the offer it says no." },
  ],
  accessibility:
    "The button says what it is and which language the page has: \"Language: English\". Every name carries its own `lang`, so a screen reader pronounces it as it should, and names from right to left keep their direction. Links have `hreflang` too. The current language is a checked item of the menu, or has `aria-current` as a link or in a row. The codes in the list are for the eye and aren't read. The offer comes right after the switcher for Tab, doesn't take the focus and isn't read by itself.",
  size: {
    limit: 4_500,
    why: "It finds the closest of the languages, names each in itself, and is a menu, a row or a field, with a search when there are many.",
  },
} as const satisfies Item;
