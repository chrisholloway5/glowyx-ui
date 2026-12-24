import type { SearchCloseIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { onRow, stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const searchCloseIconProps: PropDocs<SearchCloseIconOwnProps> = {
  on: onRow("Shows the cross or the arrow instead of the magnifier."),
  to: {
    type: '"cross" | "back"',
    default: '"cross"',
    description:
      "What the magnifier turns into: a cross to clear or to close, or an arrow back for a search that fills a phone's screen.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "search-close-icon",
  title: "Search Close Icon",
  description: "A magnifier that turns into a cross or an arrow while searching.",
  category: "icons",
  keywords: ["magnifier", "clear", "search field", "back", "cross", "find"],
  imports: ["Button", "SearchCloseIcon"],
  usage:
    'export function SearchButton({ open, onClick }: { open: boolean; onClick: () => void }) {\n  return (\n    <Button\n      variant="ghost"\n      size="icon"\n      aria-label={open ? "Close the search" : "Search"}\n      onClick={onClick}\n    >\n      <SearchCloseIcon on={open} />\n    </Button>\n  );\n}',
  clientUsage: true,
  examples: ["search-close-icon-basic", "search-close-icon-field", "search-close-icon-phone"],
  notes: [
    {
      id: "name",
      title: "Change the name with the icon",
      text: 'The icon shows what a press does now, so the button\'s name says the same: "Search" and then "Clear the search". Leave out `aria-pressed` on such a button: "Clear the search, pressed" makes no sense.',
    },
    {
      id: "loading",
      title: "While results load",
      text: "The icon says nothing about results. Put a Spinner at the other end of the field, so that people can still clear it.",
    },
  ],
  props: [{ component: "SearchCloseIcon", rows: searchCloseIconProps, inherits: svgNote }],
  variants: {
    axes: {
      to: ["cross", "back"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      state: ["off", "on"],
    },
    except: [
      { when: { state: ["off"], to: ["back"] }, why: "The magnifier is the same for both." },
    ],
  },
  exceptions: [
    {
      check: "forced-colors",
      example: "search-close-icon-basic",
      why: "The second line of the cross is out of sight on purpose until a search is open.",
    },
  ],
  accessibility:
    "Hidden from screen readers: the button's name says it. In right-to-left text the arrow points the other way, and the magnifier stays as it is.",
  motion:
    "The ring runs into the handle, which grows into the cross or the arrow, in a quarter of a second. It is CSS alone, so nothing plays when the page opens, and somebody who types and deletes quickly turns it back from where it is. With reduced motion the change is instant.",
} as const satisfies Item;
