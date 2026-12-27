import type {
  NavListActionOwnProps,
  NavListBadgeOwnProps,
  NavListGroupOwnProps,
  NavListItemOwnProps,
  NavListLabelOwnProps,
  NavListLinkOwnProps,
  NavListOwnProps,
  NavListSkeletonOwnProps,
  NavListSubTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const navListProps: PropDocs<NavListOwnProps> = {
  label: {
    type: "string",
    description:
      'Required. The name of the landmark, such as "Settings". Leave out the word navigation: a screen reader adds it.',
  },
  path: {
    type: "string | null",
    description:
      "The address of the page people are on. Each link finds out from it whether it is the current one. Of several that fit, the one with the longest address wins.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The smallest height of a row: sm 32px, md 36px, lg 40px. Under a finger all are 44px, and a long name makes its row grow.",
  },
  variant: {
    type: '"soft" | "line" | "plain"',
    default: '"soft"',
    description:
      "How the current row stands out: soft fills it and marks its start, line lights up its piece of a line along the list, plain sets it in heavier text.",
  },
  collapsed: {
    type: "boolean",
    description:
      "Shows icons only. Each name is in a tooltip, and a branch opens a menu beside its icon. Without it, the list follows the Sidebar around it.",
  },
  truncate: {
    type: "boolean",
    default: "false",
    description:
      "Cuts long names after one line, with the whole name in a title. Without it they wrap.",
  },
  openGroups: {
    type: "readonly string[]",
    description: "The values of the open branches and groups, when you hold them yourself.",
  },
  defaultOpenGroups: {
    type: "readonly string[]",
    default: "[]",
    description:
      "The values of those that are open at first. The ones around the current page open by themselves.",
  },
  onOpenGroupsChange: {
    type: "(openGroups: string[]) => void",
    description:
      "Called with all open values when somebody opens or closes one, and when a change of page opens some.",
  },
};

const groupProps: PropDocs<NavListGroupOwnProps> = {
  label: {
    type: "ReactNode",
    description:
      "The heading: a text, or a NavListLabel of your own when there is more to it, such as a button.",
  },
  collapsible: {
    type: "boolean",
    default: "false",
    description: "Makes the heading a button that opens and closes the group. It starts closed.",
  },
  value: {
    type: "string",
    description: "The name of a collapsible group in openGroups and defaultOpenGroups.",
  },
};

const labelProps: PropDocs<NavListLabelOwnProps> = {
  action: {
    type: "ReactNode",
    description: "A NavListAction at the end of the heading, such as one that adds an entry.",
  },
};

const itemProps: PropDocs<NavListItemOwnProps> = {
  value: {
    type: "string",
    description:
      "For an item with a NavListSub, which needs it: its name in openGroups. Best the address that its pages share, such as /docs/guides.",
  },
};

const linkProps: PropDocs<NavListLinkOwnProps> = {
  current: {
    type: "boolean",
    description: "Whether it is the current page. It wins over the path of the list.",
  },
  match: {
    type: '"exact" | "prefix"',
    default: '"prefix"',
    description:
      "Which pages it is current on. prefix takes those under its address too: /team on /team/3, never on /teams. exact takes only itself.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      'Dims the link and takes it out of use: a plain <a> with no href, role="link" and aria-disabled="true". It then ignores render and onClick.',
  },
  pending: {
    type: "boolean",
    default: "false",
    description:
      "Whether its page is on the way. After 150 ms a spinner takes the icon's place, so a quick page doesn't flicker.",
  },
  label: {
    type: "string",
    description:
      "Its name for the tooltip and the first letter in a list of icons. Only needed when its children hold no plain text, such as a component that translates.",
  },
};

const badgeProps: PropDocs<NavListBadgeOwnProps> = {
  value: {
    type: "number | null",
    description:
      "A count. 0 is shown and null isn't. 1,000 or more is shortened, 1.2K, and read out in full. For a word such as New, use children instead.",
  },
  label: {
    type: "string",
    description:
      'What a screen reader reads for it, such as "12 unread". By default the count in full, or the word.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language that the number is written in. By default the visitor's.",
  },
  variant: {
    type: '"default" | "secondary" | "outline" | "info" | "success" | "warning" | "error"',
    default: '"secondary"',
    description: "The look, as on Badge.",
  },
};

const actionProps: PropDocs<NavListActionOwnProps> = {
  showOn: {
    type: '"always" | "hover"',
    default: '"always"',
    description:
      "hover shows it under a pointer, with the focus on it or on its link, and while its menu is open. On a touch screen it always shows.",
  },
};

const subTriggerProps: PropDocs<NavListSubTriggerOwnProps> = {
  label: {
    type: "string",
    default: '"Show pages in" and the name of the link',
    description:
      "The whole name of the arrow beside a link, for words or a language of your own. For a whole row without plain text: its name.",
  },
};

const skeletonProps: PropDocs<NavListSkeletonOwnProps> = {
  count: { type: "number", default: "5", description: "How many rows." },
  icons: {
    type: "boolean",
    default: "true",
    description: "Whether the rows have a place for an icon.",
  },
  label: {
    type: "string",
    default: '"Loading"',
    description: "What a screen reader reads for all of it.",
  },
};

export default {
  kind: "component",
  id: "nav-list",
  title: "Nav List",
  description: "A vertical list of links with groups, icons, counts and nested levels.",
  category: "navigation",
  keywords: ["sidebar", "side navigation", "menu", "tree", "links", "settings", "documentation"],
  imports: ["NavList", "NavListItem", "NavListLink"],
  usage:
    'export function SettingsPages({ path }: { path: string }) {\n  return (\n    <NavList label="Settings" path={path}>\n      <NavListItem>\n        <NavListLink href="/settings/profile">Profile</NavListLink>\n      </NavListItem>\n      <NavListItem>\n        <NavListLink href="/settings/team">Team</NavListLink>\n      </NavListItem>\n    </NavList>\n  );\n}',
  examples: [
    "nav-list-basic",
    "nav-list-groups",
    "nav-list-nested",
    "nav-list-actions",
    "nav-list-collapsed",
    "nav-list-router",
  ],
  exampleTitles: {
    "nav-list-groups": "Groups, icons and counts",
    "nav-list-nested": "Nested levels",
    "nav-list-actions": "A menu on each entry",
    "nav-list-collapsed": "Icons only",
    "nav-list-router": "With a router",
  },
  notes: [
    {
      id: "current-page",
      title: "The current page",
      text: 'Give the list the `path` and it marks one link, also on the pages under it. When an overview such as `/settings` stands beside `/settings/team`, give it `match="exact"`: the list sorts that out by itself in the browser, but a server can\'t yet, and its HTML would show both as current for a moment. `isCurrentPath` answers the same question for links of your own.',
    },
    {
      id: "router-links",
      title: "Your router's link",
      text: "Pass it in `render`, and `href` to NavListLink itself: that is how it finds out whether it is current. Hand on what your router knows of a page that is still loading as `pending`.",
      code: '<NavListLink href="/team" render={<Link href="/team" />}>\n  Team\n</NavListLink>',
    },
    {
      id: "branches",
      title: "Branches",
      text: "An item with a `NavListSub` needs a `value`. Use the address that its pages share. Then the branch with the current page is open in the server's HTML, and in a list of icons its icon shows that the page is in there. With any other value both happen only once the page has started, or not at all. A `NavListSubTrigger` with a name is the whole row. Without children it is an arrow beside a link, for a branch that has a page of its own.",
      code: '<NavListItem value="/docs/guides">\n  <NavListSubTrigger>Guides</NavListSubTrigger>\n  <NavListSub>\n    <NavListItem>\n      <NavListLink href="/docs/guides/forms">Forms</NavListLink>\n    </NavListItem>\n  </NavListSub>\n</NavListItem>',
    },
    {
      id: "icons-only",
      title: "Icons only",
      text: "A collapsed list has no room for actions, so whatever they do needs another way there. All levels of a branch stand in one menu, with nothing to unfold. A count becomes a dot. An item without a `NavListIcon` shows the first letter of its name.",
    },
    {
      id: "loading",
      title: "While links load",
      text: "Put a `NavListSkeleton` where the items will be. A group without any item isn't shown, its heading included.",
      code: '<NavListGroup label="Projects">\n  {projects ? projects.map(renderProject) : <NavListSkeleton count={3} />}\n</NavListGroup>',
    },
  ],
  props: [
    { component: "NavList", rows: navListProps, inherits: partsNote },
    { component: "NavListGroup", rows: groupProps },
    { component: "NavListLabel", rows: labelProps },
    { component: "NavListItem", rows: itemProps },
    { component: "NavListLink", rows: linkProps },
    { component: "NavListBadge", rows: badgeProps },
    { component: "NavListAction", rows: actionProps },
    { component: "NavListSubTrigger", rows: subTriggerProps },
    { component: "NavListSkeleton", rows: skeletonProps },
  ],
  size: {
    limit: 6_200,
    why: "Eleven parts, and most of them are drawn in three ways: as a row, as an icon with a tooltip, and as an entry in the menu of a folded branch.",
  },
  variants: {
    axes: {
      variant: ["soft", "line", "plain"],
      size: ["sm", "md", "lg"],
      collapsed: [false, true],
      state: ["default", "current", "pending", "disabled", "loading"],
    },
    except: [
      {
        when: { collapsed: [true], state: ["loading"] },
        why: "Squares in a column say nothing that the same rows with names don't.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the links and buttons, one by one, as on any page." },
    { keys: "Enter", action: "Follows a link." },
    {
      keys: "Enter or Space",
      action: "On a branch or a heading: opens and closes it. On a branch's icon: opens its menu.",
    },
    { keys: "Up and Down arrows", action: "In the menu of a branch: go through its pages." },
    { keys: "Escape", action: "Closes the menu, and the focus returns to its icon." },
  ],
  accessibility:
    'A nav with a name and lists in it, one link with aria-current="page". Branches are buttons with aria-expanded and not a tree or a menu, as people expect of links. The arrow beside a link is named after it: "Show pages in Projects". Only the branches of a list of icons are menus, and there the button carries aria-current="true" when the page is inside. When the list folds or unfolds, the focus stays on the same entry. The links of a closed branch are left out of the Tab order, but the browser\'s find in page reaches them and opens the branch.',
  motion:
    "Branches open over 150 ms, and at once when reduced motion is on or the page has just started. The spinner of a pending link then stands still.",
  variables: [
    {
      name: "--glowyx-nav-list-pad",
      default: "0.75rem",
      description: "The space at both sides of a link.",
      part: "nav-list-link",
    },
    {
      name: "--glowyx-nav-list-height",
      default: "2.25rem",
      description: "The height of a link of one line. Under a finger it's 44px at least.",
      part: "nav-list-link",
    },
  ],
} as const satisfies Item;
