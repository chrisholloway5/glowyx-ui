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
    {
      id: "one-place",
      title: "Other buttons in one place",
      text: "The variables of this page hold for everything inside the element that sets them. This toolbar has lower, square buttons, and the rest of the page stays as it is. On `:root` they hold for the whole app:",
      code: '<div className="flex gap-1 [--glowyx-button-height-sm:1.75rem] [--glowyx-button-radius:0.25rem]">\n  <Button size="sm" variant="outline">\n    Bold\n  </Button>\n  <Button size="sm" variant="outline">\n    Italic\n  </Button>\n</div>',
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
  variables: [
    {
      name: "--glowyx-button-radius",
      type: "radius",
      default: "var(--glowyx-radius-control, calc(var(--radius) * 4))",
      description: "The corner.",
    },
    {
      name: "--glowyx-button-height-xs",
      default: "var(--glowyx-control-xs, 1.5rem)",
      description: "The height and width of the smallest icon button.",
    },
    {
      name: "--glowyx-button-height-sm",
      default: "var(--glowyx-control-sm, 2rem)",
      description: "The height of a small one.",
    },
    {
      name: "--glowyx-button-height-md",
      default: "var(--glowyx-control-md, 2.5rem)",
      description: "The height of the middle one.",
    },
    {
      name: "--glowyx-button-height-lg",
      default: "var(--glowyx-control-lg, 2.75rem)",
      description: "The height of a large one.",
    },
    {
      name: "--glowyx-button-pad-sm",
      default: "var(--glowyx-control-pad-sm, 0.875rem)",
      description: "The space at the sides of a small one.",
    },
    {
      name: "--glowyx-button-pad-md",
      default: "var(--glowyx-control-pad-md, 1.25rem)",
      description: "The space at the sides of the middle one.",
    },
    {
      name: "--glowyx-button-pad-lg",
      default: "var(--glowyx-control-pad-lg, 1.5rem)",
      description: "The space at the sides of a large one.",
    },
    {
      name: "--glowyx-button-text-sm",
      default: "var(--glowyx-control-text-sm, 0.8125rem)",
      description: "The text of a small one.",
    },
    {
      name: "--glowyx-button-text-md",
      default: "var(--glowyx-control-text-md, 0.875rem)",
      description: "The text of the middle one.",
    },
    {
      name: "--glowyx-button-text-lg",
      default: "var(--glowyx-control-text-lg, 1rem)",
      description: "The text of a large one.",
    },
    {
      name: "--glowyx-button-gap",
      default: "var(--glowyx-control-gap-md, 0.5rem)",
      description: "Between icon and text, at every size.",
    },
    {
      name: "--glowyx-button-weight",
      type: "number",
      default: "500",
      description: "How bold the text is.",
    },
    {
      name: "--glowyx-button-line",
      default: "var(--glowyx-line, 1px)",
      description: "The line around an outline button.",
    },
    {
      name: "--glowyx-button-icon",
      default: "var(--glowyx-icon-md, 1rem)",
      description: "An icon without a size of its own.",
    },
    {
      name: "--glowyx-button-danger-fill",
      type: "color",
      default: "var(--destructive)",
      description: "The fill of a destructive button.",
    },
    {
      name: "--glowyx-button-danger-text",
      type: "color",
      default: "var(--destructive-foreground)",
      description: "The text of a destructive button; keep it 4.5:1 from the fill.",
    },
    {
      name: "--glowyx-button-danger-line",
      type: "shadow",
      default: "0 0 #0000",
      description:
        "A line inside a destructive button, as a shadow: inset 0 0 0 1px var(--destructive).",
    },
  ],
} as const satisfies Item;
