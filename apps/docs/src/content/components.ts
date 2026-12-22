import type {
  AuroraOwnProps,
  ButtonOwnProps,
  CardPartProps,
  DialogContentProps,
  GradientTextOwnProps,
  InputProps,
} from "glowyx-ui";
import type { ComponentDoc, PropDocs, PropRow } from "./types";

const baseUi = (part: string) => `https://base-ui.com/react/components/${part}`;
const renderNote = (element: "div" | "span") => ({
  text: `Also takes any ${element} attribute. More on render in`,
  label: "Base UI's useRender",
  href: "https://base-ui.com/react/utils/use-render",
});
const everyPropOf = (part: string, label: string) => ({
  text: "Also takes every prop of",
  label,
  href: baseUi(part),
});

const renderRow: PropRow = {
  type: "ReactElement | ((props, state) => ReactElement)",
  description:
    "Renders the part as another element or component, keeping its behaviour and styles.",
};
const classNameRow: PropRow = {
  type: "string",
  description: "Classes added after the component's own, so yours win.",
};

const buttonProps: PropDocs<ButtonOwnProps> = {
  variant: {
    type: '"default" | "secondary" | "outline" | "ghost" | "destructive" | "link"',
    default: '"default"',
    description: "How much the button stands out.",
  },
  size: {
    type: '"sm" | "md" | "lg" | "icon"',
    default: '"md"',
    description: '"icon" makes a square button. Give it an aria-label.',
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "Shows a spinner and ignores clicks. The button keeps focus and its name.",
  },
};

const inputProps = {
  "aria-invalid": {
    type: "boolean",
    description: "Marks the value as wrong: the border and focus ring turn red.",
  },
  onValueChange: {
    type: "(value: string, details) => void",
    description: "Called with the new value as the user types.",
  },
  render: renderRow,
  className: classNameRow,
} satisfies Partial<PropDocs<InputProps>>;

const cardProps = {
  render: renderRow,
  className: classNameRow,
} satisfies Partial<PropDocs<CardPartProps>>;

const dialogContentProps: PropDocs<Pick<DialogContentProps, "showCloseButton">> = {
  showCloseButton: {
    type: "boolean",
    default: "true",
    description: 'Shows an icon button labelled "Close" in the top-right corner.',
  },
};

const gradientTextProps: PropDocs<GradientTextOwnProps> = {
  colors: {
    type: "string[]",
    default: "the theme's glows",
    description:
      "Colours of the gradient, in order; it loops back to the first. Check each keeps 4.5:1 on your background.",
  },
  speed: { type: "number", default: "6", description: "Seconds per cycle." },
  animate: { type: "boolean", default: "true", description: "Set false for a still gradient." },
};

const auroraProps: PropDocs<AuroraOwnProps> = {
  colors: {
    type: "[string, string, string]",
    default: "the theme's glows",
    description: "One colour per layer of light.",
  },
  speed: {
    type: "number",
    default: "1",
    description: "Drift speed: 2 is twice as fast. At 1 a cycle takes 20 seconds.",
  },
  blur: {
    type: "number",
    default: "80",
    description: "Softness of the light, in pixels. Lower it if scrolling feels heavy.",
  },
};

const pausesNote =
  "It pauses while it is off-screen or the tab is hidden, and stays still when the visitor has asked their system for reduced motion.";

export const componentDocs: ComponentDoc[] = [
  {
    slug: "button",
    title: "Button",
    description:
      "A button in six variants and four sizes, with a loading state that keeps focus and its name.",
    category: "forms",
    registryName: "button",
    imports: ["Button"],
    usage: "export function SaveButton() {\n  return <Button>Save changes</Button>;\n}",
    examples: ["button-variants", "button-sizes", "button-loading"],
    props: [
      { component: "Button", rows: buttonProps, inherits: everyPropOf("button", "Base UI Button") },
    ],
    keyboard: [{ keys: "Enter or Space", action: "Activates the button." }],
    accessibility:
      'Renders a native button with type="button". While loading it stays focusable and sets aria-busy. To style a link like a button, put buttonVariants() on the link instead of rendering a Button as one.',
    motion: "The loading spinner stops turning when reduced motion is on.",
  },
  {
    slug: "input",
    title: "Input",
    description: "A text field with a visible focus ring and an invalid state.",
    category: "forms",
    registryName: "input",
    imports: ["Input"],
    usage:
      'export function EmailField() {\n  return (\n    <label className="grid gap-1.5 font-medium text-sm">\n      Email\n      <Input type="email" autoComplete="email" />\n    </label>\n  );\n}',
    examples: ["input-basic", "input-invalid"],
    props: [
      { component: "Input", rows: inputProps, inherits: everyPropOf("input", "Base UI Input") },
    ],
    accessibility:
      "Give every input a visible label. When the value is wrong, set aria-invalid and point aria-describedby at the message, so screen readers read the problem too.",
    motion:
      "The border and focus ring change over 150 ms. With reduced motion on, they change at once.",
  },
  {
    slug: "card",
    title: "Card",
    description:
      "A surface for grouping related content, with header, title, description, action, content and footer parts.",
    category: "data-display",
    registryName: "card",
    imports: ["Card", "CardContent", "CardDescription", "CardHeader", "CardTitle"],
    usage:
      "export function PlanCard() {\n  return (\n    <Card>\n      <CardHeader>\n        <CardTitle render={<h2 />}>Pro plan</CardTitle>\n        <CardDescription>For teams that ship every week.</CardDescription>\n      </CardHeader>\n      <CardContent>Unlimited projects and priority support.</CardContent>\n    </Card>\n  );\n}",
    examples: ["card-basic"],
    props: [
      {
        component: "Card",
        rows: cardProps,
        inherits: {
          ...renderNote("div"),
          text: "Every part takes these and any div attribute. More on render in",
        },
      },
    ],
    accessibility:
      "Every part is a div. Render CardTitle as a heading at the level that fits your page, for example render={<h2 />}, so the card appears in the page outline.",
  },
  {
    slug: "dialog",
    title: "Dialog",
    description: "A window over the page that traps focus and returns it when it closes.",
    category: "overlays",
    registryName: "dialog",
    imports: [
      "Button",
      "Dialog",
      "DialogContent",
      "DialogDescription",
      "DialogHeader",
      "DialogTitle",
      "DialogTrigger",
    ],
    usage:
      'export function DeleteDialog() {\n  return (\n    <Dialog>\n      <DialogTrigger render={<Button variant="destructive" />}>\n        Delete project\n      </DialogTrigger>\n      <DialogContent>\n        <DialogHeader>\n          <DialogTitle>Delete project?</DialogTitle>\n          <DialogDescription>Its files and history go too.</DialogDescription>\n        </DialogHeader>\n      </DialogContent>\n    </Dialog>\n  );\n}',
    examples: ["dialog-basic"],
    props: [
      {
        component: "DialogContent",
        rows: dialogContentProps,
        inherits: {
          text: "For open, onOpenChange and the other props of Dialog and its parts, see",
          label: "Base UI Dialog",
          href: baseUi("dialog"),
        },
      },
    ],
    keyboard: [
      { keys: "Enter or Space", action: "On the trigger, opens the dialog." },
      { keys: "Tab", action: "Moves to the next control inside the dialog." },
      { keys: "Shift + Tab", action: "Moves to the previous control inside the dialog." },
      { keys: "Escape", action: "Closes the dialog and returns focus to the trigger." },
    ],
    accessibility:
      "The title names the dialog and the description describes it. Focus moves inside when it opens and stays there until it closes.",
    motion:
      "Opens with a short fade and scale. With reduced motion on, it appears and disappears at once.",
  },
  {
    slug: "gradient-text",
    title: "Gradient Text",
    description:
      "Text painted with a slowly moving gradient. The words stay real, selectable text.",
    category: "text-effects",
    registryName: "gradient-text",
    imports: ["GradientText"],
    usage:
      "export function Headline() {\n  return (\n    <h1>\n      Build something <GradientText>brilliant</GradientText>\n    </h1>\n  );\n}",
    examples: ["gradient-text-basic", "gradient-text-custom"],
    props: [{ component: "GradientText", rows: gradientTextProps, inherits: renderNote("span") }],
    accessibility:
      "Screen readers read the words as usual, and people can select and copy them. The default colours keep 4.5:1 contrast in light and dark mode.",
    motion: `Only the background position moves, which is cheap to paint. ${pausesNote}`,
  },
  {
    slug: "aurora",
    title: "Aurora",
    description: "Soft, drifting light behind your content.",
    category: "background-effects",
    registryName: "aurora",
    imports: ["Aurora"],
    usage:
      'export function Hero() {\n  return (\n    <section className="relative isolate overflow-hidden">\n      <Aurora />\n      <h1>Welcome</h1>\n    </section>\n  );\n}',
    examples: ["aurora-hero"],
    props: [{ component: "Aurora", rows: auroraProps, inherits: renderNote("div") }],
    accessibility:
      "Decorative: hidden from assistive tech, and clicks pass through it. Put it in a parent with relative and isolate, and check your text's contrast over the brightest part of the light.",
    motion: `Three blurred layers drift using transform only; the blur is the costly part. ${pausesNote}`,
  },
];
