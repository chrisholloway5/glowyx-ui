import type { ButtonOwnProps, ButtonProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const buttonOwnProps: PropDocs<ButtonOwnProps> = {
  variant: {
    type: '"default" | "secondary" | "outline" | "ghost" | "destructive" | "link"',
    default: '"default"',
    description: "How much the button stands out.",
  },
  size: {
    type: '"sm" | "md" | "default" | "lg" | "icon-xs" | "icon-sm" | "icon" | "icon-lg"',
    default: '"md"',
    description:
      'The height: sm 32px, md 40px, lg 44px. The icon sizes are squares: icon-xs 24px, icon-sm 32px, icon 40px, icon-lg 44px. Name them with an aria-label. To resize an icon, put a class such as size-5 on the icon itself. "default" is another name for "md", there for code written for shadcn/ui.',
  },
  loading: {
    type: "boolean",
    default: "false",
    description:
      "Shows a spinner, in place of an icon if there is one, and ignores clicks. The button keeps focus and its name.",
  },
};

const buttonProps = {
  ...buttonOwnProps,
  type: {
    type: '"button" | "submit" | "reset"',
    default: '"button"',
    description:
      'A plain HTML button in a form submits it; this one does only with type="submit". A form with several fields needs one for Enter to submit it, too.',
  },
  focusableWhenDisabled: {
    type: "boolean",
    default: "false",
    description:
      "Keeps a disabled button in the Tab order. Without it, a tooltip on a disabled button shows for a mouse but never for the keyboard.",
  },
} satisfies Partial<PropDocs<ButtonProps>>;

export default {
  kind: "component",
  id: "button",
  title: "Button",
  description:
    "A button in six variants, three heights and four icon sizes, with a loading state that keeps focus and its name.",
  category: "forms",
  keywords: ["submit", "action", "cta", "icon button", "link button"],
  imports: ["Button"],
  usage: "export function SaveButton() {\n  return <Button>Save changes</Button>;\n}",
  examples: ["button-variants", "button-sizes", "button-in-a-form", "button-loading"],
  notes: [
    {
      id: "links",
      title: "A link that looks like a button",
      text: "Put a Button's classes on the link instead of rendering a Button as one. `buttonVariants` takes `variant` and `size`, and its class `glowyx` is what lets `styles.css` style the link, so keep it.",
      code: '<a href="/pricing" className={buttonVariants({ variant: "outline" })}>\n  See the prices\n</a>',
    },
    {
      id: "server",
      title: "In a server component",
      text: "From the package, import `buttonVariants` from `glowyx-ui` anywhere. If you copied the source, a server component has to import it from `@/lib/button-variants`: your button file is a client module, and calling a function from one on the server fails.",
    },
    {
      id: "long-labels",
      title: "Long labels",
      text: "A button stays on one line, so a long label can run past a narrow screen. Shorten it and put the rest in the text beside it. Where it has to be long, let it wrap:",
      code: '<Button className="h-auto min-h-10 shrink whitespace-normal py-2">\n  Send the report to everyone in the team\n</Button>',
    },
    {
      id: "colours",
      title: "Your own colours",
      text: "To recolour one button, set its hover fill as well, as below. Change only `bg-`, and it turns to the theme's colour under a pointer. `not-data-disabled:` keeps it still while it is disabled or loading. A press lays `--foreground` thinly over any fill, so it hardly shows on a fill of nearly that colour, such as the near-black primary of shadcn/ui's neutral theme: give that one a pressed fill too, such as `not-data-disabled:active:bg-primary/70`.",
      code: '<Button className="bg-emerald-700 text-white not-data-disabled:hover:bg-emerald-800">\n  Approve\n</Button>',
    },
  ],
  props: [
    { component: "Button", rows: buttonProps, inherits: everyPropOf("button", "Base UI Button") },
  ],
  // "default" is left out of the sizes: it is another name for "md".
  variants: {
    axes: {
      variant: ["default", "secondary", "outline", "ghost", "destructive", "link"],
      size: ["sm", "md", "lg", "icon-xs", "icon-sm", "icon", "icon-lg"],
      state: ["default", "disabled", "loading"],
    },
  },
  keyboard: [{ keys: "Enter or Space", action: "Activates the button." }],
  accessibility:
    'Renders a native button with type="button". While loading it stays focusable and sets aria-busy. Name an icon button with an aria-label, or with text in an sr-only span: both stay while it loads.',
  motion: "The loading spinner stops turning when reduced motion is on.",
} as const satisfies Item;
