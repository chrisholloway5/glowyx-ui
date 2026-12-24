import type {
  WishlistButtonLabels,
  WishlistButtonOwnProps,
  WishlistMenuLabels,
  WishlistMenuOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const look = {
  itemName: {
    type: "string",
    description:
      "What is saved. It is part of the button's name, so that no two are called the same.",
  },
  variant: {
    type: '"ghost" | "outline" | "overlay"',
    default: '"ghost"',
    description:
      "outline has a border and a background. overlay is solid and has a shadow, for a button on a picture.",
  },
  shape: {
    type: '"icon" | "label"',
    default: '"icon"',
    description: "A heart alone, or with the word beside it.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "32, 40 or 44px high." },
} as const;

const buttonProps: PropDocs<WishlistButtonOwnProps> = {
  ...look,
  saved: { type: "boolean", description: "Whether it is saved, when you control it." },
  defaultSaved: {
    type: "boolean",
    default: "false",
    description: "Whether it is saved at the start.",
  },
  onSavedChange: {
    type: "(saved: boolean) => void | Promise<void>",
    description:
      "Saves it, or takes it off. With a promise the heart goes back when it is rejected, and a message says so. While one is on its way only the last press is kept.",
  },
  labels: {
    type: "Partial<WishlistButtonLabels>",
    description: "The words, for another language. They are listed below.",
  },
};

const buttonLabels: PropDocs<WishlistButtonLabels> = {
  save: { type: "string", default: '"Save"', description: 'The word with shape="label".' },
  saved: { type: "string", default: '"Saved"', description: "The same once it is saved." },
  saveName: {
    type: "(item: string) => string",
    default: '"Save Linen shirt"',
    description: "The button's name. It has to begin with the word that is seen.",
  },
  savedName: {
    type: "(item: string) => string",
    default: '"Saved Linen shirt"',
    description: "The name while the button shows the word saved.",
  },
  saveError: {
    type: "string | ((error: unknown) => string)",
    default: '"Not saved. Try again."',
    description: "Shown when saving has failed. A function gets what was thrown.",
  },
  removeError: {
    type: "string | ((error: unknown) => string)",
    default: '"Still saved. Try again."',
    description: "Shown when taking it off has failed.",
  },
};

const menuProps: PropDocs<WishlistMenuOwnProps> = {
  ...look,
  lists: {
    type: "{ id, name, has, count?, image? }[]",
    description:
      "All lists, and whether the thing is in each. count is how much a list has in it, this thing included. image is the address of a small picture.",
  },
  defaultList: {
    type: "string",
    description: "The id of the list that a press on the heart saves to. Default: the first.",
  },
  onListChange: {
    type: "(id: string, has: boolean) => void | Promise<void>",
    description:
      "Puts the thing in a list or takes it out. Your lists have to follow. A rejected promise takes the change back, with a message.",
  },
  onCreate: {
    type: "(name: string) => { id } | Promise<{ id }>",
    description:
      "Makes a list and returns it. The thing is then put in it through onListChange. Without it, no list can be made here.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes both buttons out of use." },
  labels: {
    type: "Partial<WishlistMenuLabels>",
    description: "The words, for another language. They are listed below.",
  },
};

const menuLabels: PropDocs<Omit<WishlistMenuLabels, keyof WishlistButtonLabels>> = {
  chooseLists: {
    type: "(item: string) => string",
    default: '"Choose lists for Linen shirt"',
    description: "The name of the button that opens the lists.",
  },
  listsTitle: {
    type: "(item: string) => string",
    default: '"Save Linen shirt to"',
    description: "Stands above the lists.",
  },
  savedTo: {
    type: "(list: string) => string",
    default: '"Saved to Kitchen"',
    description: "Shown after a press.",
  },
  removedFrom: {
    type: "(lists: readonly string[]) => string",
    default: '"Taken off Kitchen and Living room"',
    description: "Shown after it was taken off.",
  },
  change: { type: "string", default: '"Change"', description: "Opens the lists after a press." },
  undo: { type: "string", default: '"Undo"', description: "Puts it back in every list." },
  changeError: {
    type: "string",
    default: '"Not changed. Try again."',
    description: "Shown when a change has failed.",
  },
  count: {
    type: "(count: number) => string",
    default: '"3 items"',
    description: "How much is in a list.",
  },
  search: {
    type: "string",
    default: '"Find a list"',
    description: "The search field, which comes with the ninth list.",
  },
  noMatch: {
    type: "string",
    default: '"No list with that name"',
    description: "Shown when the search finds nothing.",
  },
  newList: { type: "string", default: '"New list"', description: "The last row." },
  newListName: {
    type: "string",
    default: '"Name of the list"',
    description: "The name of the field for a new list.",
  },
  create: { type: "string", default: '"Create"', description: "The button beside that field." },
  nameTaken: {
    type: "(name: string) => string",
    default: '"You already have a list called Kitchen."',
    description: "Shown in place of making a second list with that name.",
  },
  createError: {
    type: "string",
    default: '"Not created. Try again."',
    description: "Shown when onCreate has failed.",
  },
};

export default {
  kind: "component",
  id: "wishlist-button",
  title: "Wishlist Button",
  description: "Saves a product for later with one press, to one list or to a list of your choice.",
  category: "commerce",
  keywords: [
    "heart",
    "favourites",
    "favorites",
    "save for later",
    "wish list",
    "collection",
    "shop",
  ],
  imports: ["WishlistButton"],
  usage: '<WishlistButton itemName="Linen shirt" />',
  examples: [
    "wishlist-button-basic",
    "wishlist-button-on-a-picture",
    "wishlist-button-several-lists",
    "wishlist-button-saved-list",
    "wishlist-button-when-saving-fails",
  ],
  exampleTitles: {
    "wishlist-button-on-a-picture": "On a picture, in a card that is a link",
    "wishlist-button-saved-list": "Taking things off a saved list",
  },
  notes: [
    {
      id: "saving",
      title: "Saving it",
      text: "The button keeps no list: your app does. Return the promise of your request from `onSavedChange`, and the heart fills at once and goes back if it fails. If you hold `saved` yourself and return nothing, the heart follows `saved`: leave it as it is, and the heart goes back.",
      code: "<WishlistButton\n  itemName={product.name}\n  saved={product.saved}\n  onSavedChange={(saved) => saveProduct(product.id, saved)}\n/>",
    },
    {
      id: "guests",
      title: "Visitors without an account",
      text: "Keep what they save in the browser, and move it to their account once they have one. A press that leads to a sign-in page is where people stop saving.",
    },
    {
      id: "several",
      title: "Several lists",
      text: "`WishlistMenu` has the same heart and a second button that opens the lists. The heart saves to `defaultList` at once, and a note then offers the others. The note takes no focus and goes after six seconds if nobody is in it. A second press takes the thing off every list, and the note offers to undo that.",
      code: "<WishlistMenu\n  itemName={product.name}\n  lists={lists}\n  onListChange={(id, has) => changeList(id, product.id, has)}\n  onCreate={(name) => createList(name)}\n/>",
    },
    {
      id: "links",
      title: "Beside a link, never in one",
      text: "A button inside a link is invalid HTML, and a press on it opens the product as well. Use Link Overlay for a card that is a link as a whole: the heart stays above it.",
    },
  ],
  props: [
    {
      component: "WishlistButton",
      rows: buttonProps,
      inherits: {
        text: "Also takes count, defaultCount, showBurst and disabled, as",
        label: "Like Button",
        href: "/docs/components/like-button/",
      },
    },
    { component: "WishlistButtonLabels", rows: buttonLabels },
    { component: "WishlistMenu", rows: menuProps },
    { component: "WishlistMenuLabels", rows: menuLabels },
  ],
  variants: {
    axes: {
      lists: ["one list", "several lists"],
      variant: ["ghost", "outline", "overlay"],
      shape: ["icon", "label"],
      size: ["sm", "md", "lg"],
      state: ["not saved", "saved", "disabled"],
    },
    except: [
      {
        when: { variant: ["overlay"], shape: ["label"] },
        why: "On a picture the heart alone leaves more of it to see.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter or Space", action: "On the heart: saves it, or takes it off." },
    {
      keys: "Tab",
      action:
        "From the heart into the note that a press has opened, or to the button that opens the lists.",
    },
    { keys: "Space", action: "In the lists: puts it in a list or takes it out." },
    { keys: "Escape", action: "Closes the lists. The focus goes back to the button." },
  ],
  accessibility:
    'A toggle button. Its name stays "Save Linen shirt" and its pressed state tells whether it is. With the word on it, the name begins with the word that is seen, so that people can press it by voice. The lists are a dialog with a group of checkboxes. A failure and what a press has done are said politely, without moving the focus. On a picture the button has a solid background, so that the heart keeps its contrast.',
  motion:
    "The heart dips, fills and bursts as in Like Button. The note and the lists fade in within 150 ms. With reduced motion everything changes at once.",
  size: {
    limit: 4_300,
    why: "It is two components: the heart, and the lists with their search, the row to make a new one and the note.",
  },
} as const satisfies Item;
