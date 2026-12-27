import type {
  SettingsGroupOwnProps,
  SettingsListOwnProps,
  SettingsRowControlOwnProps,
  SettingsRowDetailsOwnProps,
  SettingsRowOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const listProps: PropDocs<SettingsListOwnProps> = {
  variant: {
    type: '"card" | "separated" | "plain"',
    default: '"card"',
    description:
      "What holds the rows together: a card for each group, only lines between the rows, or nothing.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of the rows, at least 48px, 56px or 72px. lg has larger labels.",
  },
};

const groupProps: PropDocs<SettingsGroupOwnProps> = {
  title: {
    type: "ReactNode",
    description:
      "The heading above the rows, which names the group. Without it, pass an aria-label.",
  },
  description: { type: "ReactNode", description: "A sentence under the heading." },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "2",
    description: "The level of the heading.",
  },
};

const rowProps = {
  href: {
    type: "string",
    description: "Makes the whole row a link to another page, with an arrow at its end.",
  },
  onClick: {
    type: "(event) => void",
    description:
      "Makes the whole row a button, for example one that opens a dialog. With href, it runs before the link is followed.",
  },
  align: {
    type: '"center" | "start"',
    default: '"center"',
    description: "Where the icon and the control stand beside a text of several lines.",
  },
  name: { type: "string", description: "The name its control is submitted under." },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Disables the control, or the link. A Button or a ToggleGroup, and the controls in SettingsRowDetails, need their own disabled. Say in the description who can change it.",
  },
  invalid: {
    type: "boolean",
    description: "Marks the control as wrong and shows the row's FieldError.",
  },
} satisfies Partial<PropDocs<SettingsRowOwnProps>>;

const controlProps: PropDocs<SettingsRowControlOwnProps> = {
  side: {
    type: '"auto" | "end" | "bottom"',
    default: '"auto"',
    description:
      "Where the control stands. auto moves it below the text in a row narrower than 24rem, or 32rem for a text field; a switch or a checkbox always stays. end keeps it beside the text, bottom puts it below in every row.",
  },
};

const detailsProps: PropDocs<SettingsRowDetailsOwnProps> = {
  open: {
    type: "boolean",
    default: "false",
    description: "Shows what is in it. Closed, it isn't in the page.",
  },
  openedLabel: {
    type: "string",
    default: '"More settings below."',
    description: "What a screen reader hears when it opens.",
  },
};

export default {
  kind: "component",
  id: "settings-list",
  title: "Settings List",
  description:
    "Rows of settings, each with its label at one side and its control at the other, for preferences and account pages.",
  category: "forms",
  keywords: [
    "settings",
    "preferences",
    "options",
    "switch list",
    "account page",
    "notification settings",
    "grouped list",
  ],
  imports: ["SettingsList", "SettingsRow", "SettingsRowControl", "SettingsRowLabel", "Switch"],
  usage:
    'export function EmailSettings() {\n  return (\n    <SettingsList>\n      <SettingsRow name="summary">\n        <SettingsRowLabel>Weekly summary</SettingsRowLabel>\n        <SettingsRowControl>\n          <Switch defaultChecked />\n        </SettingsRowControl>\n      </SettingsRow>\n    </SettingsList>\n  );\n}',
  examples: [
    "settings-list-notifications",
    "settings-list-mixed",
    "settings-list-links",
    "settings-list-details",
    "settings-list-locked",
  ],
  exampleTitles: {
    "settings-list-notifications": "Notifications",
    "settings-list-mixed": "Other controls, with icons",
    "settings-list-links": "Rows that lead to a page",
    "settings-list-details": "More settings under a row",
    "settings-list-locked": "Wrong, locked, and a button",
  },
  notes: [
    {
      id: "row",
      title: "A row is a Field",
      text: "`SettingsRow` names its control, describes it and marks it as wrong, as a `Field` does, so a `FieldError` can stand in it and a `Form` around the list submits it. One row takes one control. `SettingsRow` also takes `validate` and the other props of `Field`. A control that is a group, such as `SegmentedControl`, is named by text and not by a `label` of HTML:",
      code: "<SettingsRowLabel nativeLabel={false} render={<span />}>\n  Density\n</SettingsRowLabel>",
    },
    {
      id: "links",
      title: "Rows as links",
      text: "With `href` or `onClick`, the label is the link or the button, and it can be pressed anywhere in the row. Don't put another control in such a row: the `SettingsRowControl` is for the current value, as text. For the link of a router, render the label as one and keep the `href`:",
      code: '<SettingsRow href="/settings/members">\n  <SettingsRowLabel render={<Link href="/settings/members" />}>Members</SettingsRowLabel>\n</SettingsRow>',
    },
    {
      id: "details",
      title: "Settings that open more settings",
      text: "Give `SettingsRowDetails` the same state as the switch. Each control in it needs a `Field` of its own, because the row's belongs to the switch. Closed details aren't in the page and aren't submitted, so keep their values in your own state if they should come back.",
    },
    {
      id: "saving",
      title: "Saving",
      text: "People expect a switch to work at once, so save when it changes and set it back with a message if that fails. If the page has a Save button instead, say so near the list.",
    },
  ],
  props: [
    { component: "SettingsList", rows: listProps, inherits: partsNote },
    { component: "SettingsGroup", rows: groupProps },
    { component: "SettingsRow", rows: rowProps },
    { component: "SettingsRowControl", rows: controlProps },
    { component: "SettingsRowDetails", rows: detailsProps },
  ],
  size: {
    limit: 3300,
    why: "One file holds nine small parts, and a row has to tie its label, its text and its control together for screen readers.",
  },
  variants: {
    axes: {
      variant: ["card", "separated", "plain"],
      size: ["sm", "md", "lg"],
      control: ["switch", "select", "toggle-group", "button", "input", "link"],
      state: ["default", "disabled", "invalid", "open"],
    },
    except: [
      {
        when: { state: ["open"], control: ["select", "toggle-group", "button", "input", "link"] },
        why: "Details open below any row in the same way.",
      },
      {
        when: { state: ["invalid"], control: ["button", "link"] },
        why: "A button or a link has no value that could be wrong.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the control of each row, or to the row where it is a link." },
    { keys: "Enter", action: "Follows a row that is a link, or presses one that is a button." },
  ],
  accessibility:
    "The label names the control and works it when it is pressed; the description is read after it. In a row that is a link, the value and the description are read after the label. A group is a region named by its heading. Icons are hidden from screen readers. When details open, a screen reader hears that there is more below, since the focus stays on the switch.",
  motion: "Details open and close in 150 ms, or at once with reduced motion.",
} as const satisfies Item;
