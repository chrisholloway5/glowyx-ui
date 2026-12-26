import type {
  MenuContentProps,
  MenuProps,
  UserMenuHeaderProps,
  UserMenuOwnProps,
  UserMenuSignOutOwnProps,
  UserMenuThemeOwnProps,
  UserMenuTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import { alignRow, sideOffsetRow, sideRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<UserMenuOwnProps & Pick<MenuProps, "open" | "defaultOpen" | "onOpenChange">> =
  {
    name: {
      type: "string | null",
      description: "The person's name. Without one the address stands in its place.",
    },
    email: {
      type: "string | null",
      description: "The address they sign in with, or a user name.",
    },
    image: {
      type: "string | null",
      description:
        "The address of a picture. Until it has loaded, and without one, their initials stand there.",
    },
    mark: {
      type: "ReactNode",
      description:
        "What stands in the corner of the button's picture: a dot for a status, or a count, as on AvatarMark.",
    },
    markLabel: {
      type: "string | ((count: number) => string)",
      description: 'What the mark means, read after the name: "Online". For a count, a function.',
    },
    label: {
      type: "string",
      default: '"Account"',
      description:
        "What a screen reader hears before the name, and what stands there while neither name nor address is known.",
    },
    loading: {
      type: "boolean",
      default: "false",
      description: "While nobody knows yet who is signed in: a grey shape of the button's size.",
    },
    open: { type: "boolean", description: "Whether the menu is open. Use it with onOpenChange." },
    defaultOpen: {
      type: "boolean",
      default: "false",
      description: "Whether the menu starts open.",
    },
    onOpenChange: {
      type: "(open: boolean, details) => void",
      description: "Called when the menu opens or closes.",
    },
  };

const trigger: PropDocs<UserMenuTriggerOwnProps> = {
  variant: {
    type: '"avatar" | "row"',
    default: '"avatar"',
    description: "The picture alone, for a header, or a row with the name and the address too.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The picture is 32, 40 or 44px, the row at least 40, 48 or 56px high.",
  },
  collapsed: {
    type: "boolean",
    description:
      "Leaves only the picture of a row. Left out, the row does what the Sidebar around it does.",
  },
};

const header: PropDocs<Pick<UserMenuHeaderProps, "children">> = {
  children: {
    type: "ReactNode",
    description: "What follows the two lines, such as a Badge with the plan.",
  },
};

const theme: PropDocs<UserMenuThemeOwnProps> = {
  value: {
    type: '"light" | "dark" | "system"',
    required: true,
    description: "What was chosen. While it is undefined, nothing is marked.",
  },
  onValueChange: {
    type: '(value: "light" | "dark" | "system", details: ThemeChangeDetails) => void',
    required: true,
    description: "Called when another theme is chosen. Change the page here. The menu stays open.",
  },
  label: {
    type: "string",
    default: '"Theme"',
    description: "The words before the choices, which also name them.",
  },
  labels: {
    type: "Partial<ThemeMenuLabels>",
    description: "The names of the three choices, for another language.",
  },
  icon: {
    type: "ReactNode",
    default: "a palette",
    description: "The icon before the words. Pass null in a menu whose entries have none.",
  },
};

const signOut: PropDocs<UserMenuSignOutOwnProps> = {
  onSignOut: {
    type: "() => void | Promise<unknown>",
    required: true,
    description:
      "Signs out. While its promise is on its way the menu stays open with a spinner, and a second press does nothing. Then the menu closes.",
  },
  onError: {
    type: "(error: unknown) => void",
    description:
      "Called with what it threw. The menu stays open, so that one can try again. Without it, the error goes to the console.",
  },
  pendingLabel: {
    type: "string",
    default: '"Signing out"',
    description: "The words while it is on its way, also read aloud.",
  },
};

const content: PropDocs<Pick<MenuContentProps, "side" | "align" | "sideOffset">> = {
  side: sideRow("the menu", "the button"),
  align: alignRow("the menu", "the button", '"end"'),
  sideOffset: { ...sideOffsetRow("the menu", "the button"), default: "8" },
};

const partOfMenu = (part: string) => ({
  text: `Also takes every prop of ${part}. More on`,
  label: "Menu",
  href: "/docs/components/menu/",
});

export default {
  kind: "component",
  id: "user-menu",
  title: "User Menu",
  description: "The signed-in person's picture and name, with account, theme and sign out.",
  category: "navigation",
  keywords: [
    "account menu",
    "profile menu",
    "avatar menu",
    "user dropdown",
    "nav user",
    "sign out",
    "log out",
    "account switcher",
  ],
  imports: [
    "MenuLinkItem",
    "MenuSeparator",
    "UserMenu",
    "UserMenuContent",
    "UserMenuHeader",
    "UserMenuSignOut",
    "UserMenuTrigger",
  ],
  usage:
    'export function AccountMenu({ signOut }: { signOut: () => Promise<void> }) {\n  return (\n    <UserMenu name="Ada Berg" email="ada.berg@example.com">\n      <UserMenuTrigger />\n      <UserMenuContent>\n        <UserMenuHeader />\n        <MenuSeparator />\n        <MenuLinkItem href="/settings">Settings</MenuLinkItem>\n        <MenuSeparator />\n        <UserMenuSignOut onSignOut={signOut} />\n      </UserMenuContent>\n    </UserMenu>\n  );\n}',
  clientUsage: true,
  examples: [
    "user-menu-basic",
    "user-menu-sidebar",
    "user-menu-theme",
    "user-menu-accounts",
    "user-menu-signed-out",
  ],
  exampleTitles: {
    "user-menu-basic": "At the end of a header",
    "user-menu-sidebar": "At the foot of a sidebar",
    "user-menu-theme": "With a choice of the theme",
    "user-menu-accounts": "Two accounts",
    "user-menu-signed-out": "A button to sign in, in the same place",
  },
  notes: [
    {
      id: "who",
      title: "Who is signed in",
      text: "`name`, `email` and `image` take null and undefined, as a session gives them. Without a name the address stands in its place, and without both the word of `label`. A long address is cut in its middle, since its end tells two accounts of one person apart, and it is written out in its title. The initials come from the name, or from what stands before the @.",
    },
    {
      id: "entries",
      title: "The entries are Menu's",
      text: "Between the header and the end you put what `Menu` has: `MenuLinkItem` for a page, `MenuItem` for an action, `MenuSeparator`, and `MenuSub` for a list of other accounts.",
    },
    {
      id: "unknown",
      title: "Until you know who it is",
      text: "A page that comes from a static host doesn't know who opens it. Pass `loading` until your session has answered. The grey shape has the size of the button, so nothing moves when the picture comes. Then show the menu, or a button to sign in.",
      code: 'if (session.status === "loading") {\n  return (\n    <UserMenu loading>\n      <UserMenuTrigger />\n    </UserMenu>\n  );\n}',
    },
    {
      id: "theme-row",
      title: "The theme in the menu",
      text: "`UserMenuTheme` says what was chosen and changes nothing by itself. `ThemeProvider` changes the page and remembers the choice. The menu stays open meanwhile, so that people can compare.",
      code: "const { mode, setMode } = useTheme();\n\nreturn <UserMenuTheme value={mode} onValueChange={setMode} />;",
    },
    {
      id: "leaving",
      title: "Signing out",
      text: "Give back your promise, and the menu shows that something is going on until it ends. It goes on when somebody closes the menu meanwhile. Say in `onError` that it failed: the entry can be pressed again then.",
      code: '<UserMenuSignOut\n  onSignOut={() => session.end()}\n  onError={() => toast.error("You are still signed in. Try again.")}\n/>',
    },
    {
      id: "fold",
      title: "In a sidebar",
      text: 'Put it in the `SidebarFooter` with `variant="row"`. When the sidebar folds to its icons, the row folds to its picture. The menu opens upwards there, because there is no room below.',
    },
  ],
  props: [
    { component: "UserMenu", rows: root, inherits: everyPropOf("menu", "Base UI Menu") },
    { component: "UserMenuTrigger", rows: trigger, inherits: everyPropOf("menu", "Base UI Menu") },
    { component: "UserMenuContent", rows: content, inherits: partOfMenu("MenuContent") },
    { component: "UserMenuHeader", rows: header, inherits: partOfMenu("MenuGroupLabel") },
    { component: "UserMenuTheme", rows: theme, inherits: partOfMenu("MenuRadioGroup") },
    { component: "UserMenuSignOut", rows: signOut, inherits: partOfMenu("MenuItem") },
  ],
  variants: {
    axes: {
      variant: ["avatar", "row"],
      size: ["sm", "md", "lg"],
      state: ["default", "loading", "collapsed"],
    },
    except: [
      {
        when: { variant: ["avatar"], state: ["collapsed"] },
        why: "The picture alone has nothing to fold.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter, Space or Arrow Down", action: "On the button, opens the menu." },
    { keys: "Arrow Up and Arrow Down", action: "Go through all entries, the three themes too." },
    { keys: "Arrow Left and Arrow Right", action: "Go from theme to theme within their row." },
    { keys: "A letter", action: "To the entry that begins with it." },
    { keys: "Escape", action: "Closes the menu, and the button has the focus again." },
  ],
  accessibility:
    'The button is named after the person: "Account: Ada Berg", followed by what the mark means. The header is no entry but the name of the group, so it is read when one enters the menu. The themes are a set of radio items with a name. While signing out, the entry says so aloud and is marked as busy, and it keeps the focus.',
  motion:
    "The menu fades and scales in over 150 ms, the ring round the picture lights up in the same time. With reduced motion both are there at once.",
  picture: { press: "Account: Ada Berg" },
  size: {
    limit: 3500,
    why: "Six parts: a button in two forms with their grey shapes, a header that cuts addresses, a row of themes with arrows of its own, and signing out with its states.",
  },
  variables: [
    {
      name: "--glowyx-user-menu-width",
      default: "15rem",
      description: "The least width of the menu.",
      part: "user-menu-content",
    },
  ],
} as const satisfies Item;
