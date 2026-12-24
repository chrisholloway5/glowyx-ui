import type { AlertOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const alertProps: PropDocs<AlertOwnProps> = {
  variant: {
    type: '"default" | "info" | "success" | "warning" | "error"',
    default: '"default"',
    description:
      "The status. Each of the four shows its own icon in a filled chip; default shows none. A failure is error here: destructive is the look of a Button or MenuItem that deletes something.",
  },
  icon: {
    type: "ReactNode",
    description: "Replaces the status icon. Pass null to show no icon.",
  },
  appearance: {
    type: '"card" | "soft" | "solid"',
    default: '"card"',
    description:
      "How much it stands out: a plain card with a coloured icon, a card tinted in the status's colour, or one filled with it.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The padding, the text and the icon.",
  },
};

export default {
  kind: "component",
  id: "alert",
  title: "Alert",
  description: "A message that stands out from the page, with an optional status.",
  category: "feedback",
  keywords: ["callout", "banner", "notice", "inline message", "warning", "error message"],
  imports: ["Alert", "AlertDescription", "AlertTitle"],
  usage:
    'export function SignInAlert() {\n  return (\n    <Alert variant="info">\n      <AlertTitle>New sign-in</AlertTitle>\n      <AlertDescription>\n        Someone signed in to your account from a new browser.\n      </AlertDescription>\n    </Alert>\n  );\n}',
  examples: ["alert-basic", "alert-status"],
  props: [
    {
      component: "Alert",
      rows: alertProps,
      inherits: {
        ...renderNote("div"),
        text: "Alert, AlertTitle and AlertDescription also take any div attribute. More on render in",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["default", "info", "success", "warning", "error"],
      appearance: ["card", "soft", "solid"],
      size: ["sm", "md"],
      icon: [true, false],
    },
  },
  accessibility:
    'An error or a warning has role alert: a screen reader reads it as soon as it appears, over what it was saying. The others have role status, which waits for a pause. Pass another role to change that, such as role="alert" for a calm message that must be heard at once. A message that is part of the page from the start needs neither: pass role="none", so it isn\'t announced when the page opens. The icon is decorative, so say what happened in AlertTitle.',
  variables: [
    {
      name: "--glowyx-alert-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner.",
    },
    { name: "--glowyx-alert-pad", default: "1rem", description: "The space inside." },
    {
      name: "--glowyx-alert-gap",
      default: "0.75rem",
      description: "Between icon, text and buttons.",
    },
    {
      name: "--glowyx-alert-line",
      default: "var(--glowyx-line, 1px)",
      description: "The line around it.",
    },
  ],
} as const satisfies Item;
