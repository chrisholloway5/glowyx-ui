import type {
  AccordionContentProps,
  AccordionItemProps,
  AccordionProps,
  AccordionTriggerProps,
  AlertDialogContentProps,
  AlertDialogProps,
  AlertOwnProps,
  AuroraOwnProps,
  AvatarFallbackProps,
  AvatarGroupProps,
  AvatarImageProps,
  AvatarProps,
  BadgeOwnProps,
  BarChartOwnProps,
  BreadcrumbsEllipsisOwnProps,
  BreadcrumbsOwnProps,
  BreadcrumbsSeparatorProps,
  ButtonOwnProps,
  ButtonProps,
  CardProps,
  ChartSeries,
  CheckboxGroupProps,
  CheckboxProps,
  CollapsibleContentProps,
  CollapsibleProps,
  ComboboxContentProps,
  ComboboxInputProps,
  ComboboxProps,
  ContextMenuContentProps,
  ContextMenuProps,
  DialogContentProps,
  DonutChartOwnProps,
  DrawerContentProps,
  DrawerProps,
  FieldErrorProps,
  FieldProps,
  FormProps,
  GradientTextOwnProps,
  InputOwnProps,
  InputProps,
  KbdProps,
  LabelProps,
  LineChartOwnProps,
  LineChartSeries,
  MenuCheckboxItemProps,
  MenuContentProps,
  MenuItemProps,
  MenuLinkItemProps,
  MenuProps,
  MenuRadioGroupProps,
  MenuTriggerProps,
  NumberFieldOwnProps,
  NumberFieldProps,
  PaginationEllipsisOwnProps,
  PaginationLinkOwnProps,
  PaginationOwnProps,
  PaginationRangeOptions,
  PaginationStepOwnProps,
  PopoverContentProps,
  PopoverProps,
  PopoverTriggerProps,
  PreviewCardContentProps,
  PreviewCardProps,
  PreviewCardTriggerProps,
  ProgressProps,
  ProgressValueProps,
  RadioGroupItemProps,
  RadioGroupProps,
  ScrollAreaProps,
  SelectContentProps,
  SelectProps,
  SelectTriggerProps,
  SelectValueProps,
  SeparatorProps,
  SkeletonProps,
  SliderOwnProps,
  SliderProps,
  SparklineOwnProps,
  SpinnerOwnProps,
  SwitchProps,
  TableHeadOwnProps,
  TableProps,
  TableSortButtonProps,
  TabsContentProps,
  TabsListProps,
  TabsProps,
  TabsTriggerProps,
  TextareaOwnProps,
  TextareaProps,
  ToasterOwnProps,
  ToasterProps,
  ToastOptions,
  ToggleGroupProps,
  ToggleOwnProps,
  ToggleProps,
  TooltipContentProps,
  TooltipProps,
  TooltipProviderProps,
  TooltipTriggerProps,
} from "glowyx-ui";
import type { ComponentDoc, PropDocs, PropRow } from "./types";

const baseUi = (part: string) => `https://base-ui.com/react/components/${part}`;
/** The elements a useRender part renders, which the note under its props table names. */
type PartElement = "button" | "div" | "figure" | "kbd" | "label" | "nav" | "ol" | "span" | "table";
export const renderNote = (element: PartElement) => ({
  text: `Also takes any ${element} attribute. More on render in`,
  label: "Base UI's useRender",
  href: "https://base-ui.com/react/utils/use-render",
});
/** The note under the one props table of a component whose parts render different elements. */
export const partsNote = {
  ...renderNote("div"),
  text: "Every part also takes render, className and any attribute of its element. More on render in",
};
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
/** The Portal's `container` prop, for the part that renders `what` into it. */
const containerRow = (what: string): PropRow => ({
  type: "HTMLElement | ShadowRoot | RefObject<HTMLElement | ShadowRoot | null> | null",
  default: "document.body",
  description: `The element ${what} is rendered into.`,
});
/** The Positioner's `side`, for the popup `popup` that opens beside `anchor`. */
const sideRow = (popup: string, anchor: string, defaultSide = '"bottom"'): PropRow => ({
  type: '"top" | "bottom" | "left" | "right" | "inline-start" | "inline-end"',
  default: defaultSide,
  description: `Which side of ${anchor} ${popup} opens on. "inline-end" is the right, or the left in a right-to-left page with DirectionProvider, and "inline-start" the other side.`,
});
/** The Positioner's `sideOffset`. */
const sideOffsetRow = (popup: string, anchor: string): PropRow => ({
  type: "number",
  default: "4",
  description: `The gap between ${anchor} and ${popup}, in pixels.`,
});
/** The Positioner's `align`. */
const alignRow = (popup: string, anchor: string, defaultAlign = '"center"'): PropRow => ({
  type: '"start" | "center" | "end"',
  default: defaultAlign,
  description: `How ${popup} lines up with ${anchor} along that side.`,
});
/** The Positioner's `alignOffset`. */
const alignOffsetRow = (popup: string): PropRow => ({
  type: "number",
  default: "0",
  description: `How far ${popup} moves from that alignment, in pixels.`,
});
/** The Positioner's `collisionPadding`. */
const collisionPaddingRow = (popup: string): PropRow => ({
  type: "Padding",
  default: "5",
  description: `How close ${popup} may come to the edge of the screen before it moves, in pixels.`,
});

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

const inputOwnProps: PropDocs<InputOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The height: 32, 40 or 44px, as Button's. It replaces HTML's size, which counts characters. Set a width with a class.",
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

const textareaOwnProps: PropDocs<TextareaOwnProps> = {
  autoGrow: {
    type: "boolean",
    default: "false",
    description:
      "Grows with its content instead of scrolling, where the browser supports CSS field-sizing.",
  },
};

const textareaProps = {
  rows: {
    type: "number",
    description:
      "How many lines tall the field is. It is never under 5rem, about three lines, unless you pass a smaller min-h-* class. With autoGrow it has no effect: set a min-h-* class instead.",
  },
  onValueChange: {
    type: "(value: string, details) => void",
    description: "Called with the new value as the user types.",
  },
  "aria-invalid": {
    type: "boolean",
    description: "Marks the value as wrong: the border and focus ring turn red.",
  },
} satisfies Partial<PropDocs<TextareaProps>>;

const labelProps = {
  render: renderRow,
  className: classNameRow,
} satisfies Partial<PropDocs<LabelProps>>;

const fieldProps = {
  invalid: {
    type: "boolean",
    description: "Marks the field invalid: its control turns red and its FieldError shows.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Disables the control inside and dims its label.",
  },
  name: {
    type: "string",
    description: "The name the control's value is submitted under in a form.",
  },
  validationMode: {
    type: '"onSubmit" | "onBlur" | "onChange"',
    default: '"onSubmit"',
    description:
      "When the field first checks its constraints, such as required. onSubmit works only inside a Form. In onBlur an error can appear as a person presses the submit button and move it from under the click: leave room for it, or keep the default.",
  },
} satisfies Partial<PropDocs<FieldProps>>;

const fieldErrorProps = {
  match: {
    type: 'boolean | "valueMissing" | "typeMismatch" | \u2026',
    description:
      "Without match, the error shows whenever its Field is invalid, whether from the invalid prop or a failed constraint. Give match a constraint name to show it for that failure only.",
  },
} satisfies Partial<PropDocs<FieldErrorProps>>;

const formProps = {
  onFormSubmit: {
    type: "(values, eventDetails) => void",
    description:
      "Called on submit once every Field is right, with the values by the name of each Field. The browser doesn't send the form itself.",
  },
  errors: {
    type: "Record<string, string | string[]>",
    description: "Messages from a server, each under the name of the Field it belongs to.",
  },
  validationMode: {
    type: '"onSubmit" | "onBlur" | "onChange"',
    default: '"onSubmit"',
    description:
      "When its Fields first check their constraints. A Field's own validationMode wins over this one. In onBlur an error can move the submit button from under a click, so leave room for it.",
  },
  actionsRef: {
    type: "RefObject<{ validate: (name?) => void } | null>",
    description: "Checks every Field from code, or only the one with that name.",
  },
} satisfies Partial<PropDocs<FormProps>>;

const checkboxProps = {
  checked: {
    type: "boolean",
    description: "Whether the box is checked. Use with onCheckedChange to control it.",
  },
  defaultChecked: {
    type: "boolean",
    default: "false",
    description:
      "Whether the box starts checked, when you do not control it. A form reset goes back to it.",
  },
  onCheckedChange: {
    type: "(checked: boolean, details) => void",
    description: "Called when the user checks or unchecks the box.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Stops the box from being checked or unchecked. A disabled Fieldset around it does so only when the box is in a Field, and a native disabled fieldset never does: pass disabled here, to its group or to its Field.",
  },
  indeterminate: {
    type: "boolean",
    default: "false",
    description: "Shows a dash and is read as mixed. Use it for a box that stands for several.",
  },
  parent: {
    type: "boolean",
    default: "false",
    description:
      "Inside a CheckboxGroup with allValues: checks every option, and is mixed while only some are.",
  },
  name: {
    type: "string",
    description: "The name its value is submitted under in a form.",
  },
  value: {
    type: "string",
    description: "Its value in a CheckboxGroup, and the value submitted when checked.",
  },
} satisfies Partial<PropDocs<CheckboxProps>>;

const checkboxGroupProps = {
  value: {
    type: "string[]",
    description: "The values of the checked boxes. Use with onValueChange to control the group.",
  },
  defaultValue: {
    type: "string[]",
    description:
      "The values checked at the start, when you do not control the group. A form reset goes back to them.",
  },
  onValueChange: {
    type: "(value: string[], details) => void",
    description: "Called when the checked boxes change.",
  },
  allValues: {
    type: "string[]",
    description: "Every value in the group. A box with parent uses it to check them all.",
  },
} satisfies Partial<PropDocs<CheckboxGroupProps>>;

const radioGroupProps = {
  value: {
    type: "string",
    description:
      "The value of the checked option. Use with onValueChange to control the group. Both keep the type of your values, such as a union of strings.",
  },
  defaultValue: {
    type: "string",
    description:
      "The value checked at the start, when you do not control the group. A form reset goes back to it.",
  },
  onValueChange: {
    type: "(value: string, details) => void",
    description: "Called with the new value when another option is checked.",
  },
  name: {
    type: "string",
    description: "The name the checked value is submitted under in a form.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Stops every option from being checked. A disabled Fieldset around the group does so only when the group is in a Field, and a native disabled fieldset never does: pass disabled here or to its Field.",
  },
  inputRef: {
    type: "React.Ref<HTMLInputElement>",
    description:
      "Moves the focus from code: inputRef.current.focus() goes to the checked option, or to the first enabled one while none is checked. The group's own ref is a div, which can't take the focus.",
  },
} satisfies Partial<PropDocs<RadioGroupProps>>;

const radioGroupItemProps = {
  value: {
    type: "string",
    description: "The value the group holds when this option is checked.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Stops this option from being checked.",
  },
} satisfies Partial<PropDocs<RadioGroupItemProps>>;

const switchProps = {
  checked: {
    type: "boolean",
    description: "Whether the switch is on. Use with onCheckedChange to control it.",
  },
  defaultChecked: {
    type: "boolean",
    default: "false",
    description:
      "Whether the switch starts on, when you do not control it. A form reset goes back to it.",
  },
  onCheckedChange: {
    type: "(checked: boolean, details) => void",
    description: "Called with the new state when the switch is turned on or off.",
  },
  name: {
    type: "string",
    description:
      "The name the value is submitted under in a form. A checked switch submits the value on.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Stops the switch from being turned on or off. A disabled Fieldset around it does so only when the switch is in a Field, and a native disabled fieldset never does: pass disabled here or to its Field.",
  },
} satisfies Partial<PropDocs<SwitchProps>>;

const toggleOwnProps: PropDocs<ToggleOwnProps> = {
  variant: {
    type: '"default" | "outline"',
    default: '"default"',
    description: '"default" has no border until pressed; "outline" has an input-coloured border.',
  },
  size: {
    type: '"sm" | "md" | "default" | "lg" | "icon-sm" | "icon" | "icon-lg"',
    default: '"md"',
    description:
      'Height: 32, 40 or 44 px. The icon sizes are squares of the same heights, for a toggle with only an icon. "default" is another name for "md", for code written for shadcn/ui.',
  },
};

const toggleProps = {
  pressed: {
    type: "boolean",
    description: "Whether the toggle is pressed. Use with onPressedChange to control it.",
  },
  defaultPressed: {
    type: "boolean",
    default: "false",
    description: "Whether the toggle starts pressed, when you do not control it.",
  },
  onPressedChange: {
    type: "(pressed: boolean, details) => void",
    description: "Called with the new state when the toggle is pressed or released.",
  },
} satisfies Partial<PropDocs<ToggleProps>>;

const toggleGroupProps = {
  value: {
    type: "string[]",
    description:
      "The values of the pressed toggles. Use with onValueChange to control the group. Both keep the type of your values, such as a union of strings.",
  },
  defaultValue: {
    type: "string[]",
    description: "The values of the toggles that start pressed, when you do not control it.",
  },
  onValueChange: {
    type: "(value: string[], details) => void",
    description: "Called with the values of every pressed toggle when one changes.",
  },
  multiple: {
    type: "boolean",
    default: "false",
    description:
      "Lets several toggles be pressed at once. Otherwise pressing one releases the rest.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "The direction the toggles run, and which arrow keys move between them.",
  },
} satisfies Partial<PropDocs<ToggleGroupProps>>;

const tabsProps = {
  value: {
    type: "string | number | null",
    description: "The value of the selected tab. Use with onValueChange to control the tabs.",
  },
  defaultValue: {
    type: "string | number | null",
    default: "the first tab that isn't disabled",
    description: "The value of the tab that starts selected, when you do not control it.",
  },
  onValueChange: {
    type: "(value: string | number | null, details) => void",
    description: "Called with the new value when the selected tab changes.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "The direction the tabs run, and which arrow keys move between them.",
  },
} satisfies Partial<PropDocs<TabsProps>>;

const tabsListProps = {
  activateOnFocus: {
    type: "boolean",
    default: "true",
    description:
      "Shows a tab's panel as soon as the arrow keys reach it. Set false to wait for Enter or Space.",
  },
  loopFocus: {
    type: "boolean",
    default: "true",
    description: "Moves focus from the last tab to the first, and back.",
  },
} satisfies Partial<PropDocs<TabsListProps>>;

const tabsTriggerProps = {
  value: {
    type: "string | number",
    description: "Names the tab. Matches the value of its TabsContent.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Dims the tab and keeps it from being chosen.",
  },
} satisfies Partial<PropDocs<TabsTriggerProps>>;

const tabsContentProps = {
  value: {
    type: "string | number",
    description: "Names the panel. Matches the value of its TabsTrigger.",
  },
  keepMounted: {
    type: "boolean",
    default: "false",
    description: "Keeps the panel in the page, hidden, while its tab is not selected.",
  },
} satisfies Partial<PropDocs<TabsContentProps>>;

/** The className of AccordionContent and of CollapsibleContent. */
const panelClassNameRow: PropRow = {
  type: "string | (state) => string",
  description:
    "Classes for the panel. Its children sit in an element of ours inside it, so classes that lay them out, such as flex and gap-4, go on an element of your own around them.",
};

const accordionProps = {
  value: {
    type: "string[]",
    description:
      "The values of the open sections. Use with onValueChange to control the accordion. Both keep the type of your values, such as a union of strings.",
  },
  defaultValue: {
    type: "string[]",
    description: "The values of the sections that start open, when you do not control it.",
  },
  onValueChange: {
    type: "(value: string[], details) => void",
    description: "Called with the values of the open sections when one opens or closes.",
  },
  multiple: {
    type: "boolean",
    default: "false",
    description: "Lets several sections be open at once. By default opening one closes the others.",
  },
  hiddenUntilFound: {
    type: "boolean",
    default: "true",
    description:
      "Keeps closed panels in the page, hidden until found, so find in page and search engines reach their text. Set false to leave closed panels out.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Dims every section and keeps them from opening or closing.",
  },
} satisfies Partial<PropDocs<AccordionProps>>;

const accordionItemProps = {
  value: {
    type: "string",
    description: "Names the section. Appears in the accordion's value while the section is open.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Dims the section and keeps it from opening or closing.",
  },
} satisfies Partial<PropDocs<AccordionItemProps>>;

const accordionTriggerProps = {
  className: {
    type: "string | (state) => string",
    description:
      "Classes for the button. Its focus ring is an outline on ::before: change it with focus-visible:before:outline-*, such as focus-visible:before:outline-red-600. The usual focus-visible:ring-* adds a second ring.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description:
      "The level of the heading that holds the trigger. Choose the one that fits your page.",
  },
} satisfies Partial<PropDocs<AccordionTriggerProps>>;

const accordionContentProps = {
  className: panelClassNameRow,
} satisfies Partial<PropDocs<AccordionContentProps>>;

const collapsibleProps = {
  open: {
    type: "boolean",
    description: "Whether the content is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether the content starts open, when you do not control it.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called with the new state when the content opens or closes.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Dims the trigger and keeps the content from opening or closing.",
  },
} satisfies Partial<PropDocs<CollapsibleProps>>;

const collapsibleContentProps = {
  className: panelClassNameRow,
  keepMounted: {
    type: "boolean",
    default: "false",
    description:
      "Keeps the content in the page, hidden, while it is closed. Form fields in it are then still sent with their form.",
  },
  hiddenUntilFound: {
    type: "boolean",
    default: "false",
    description:
      "Keeps closed content in the page, hidden until found, so find in page reaches its text. Form fields in it are then still sent with their form.",
  },
} satisfies Partial<PropDocs<CollapsibleContentProps>>;

const breadcrumbsOwnProps: PropDocs<BreadcrumbsOwnProps> = {
  label: {
    type: "string",
    default: '"Breadcrumbs"',
    description: "Accessible name of the navigation landmark.",
  },
};

const breadcrumbsSeparatorProps = {
  children: {
    type: "ReactNode",
    default: "an arrow",
    description: "The mark between two items.",
  },
} satisfies Partial<PropDocs<BreadcrumbsSeparatorProps>>;

const breadcrumbsEllipsisOwnProps: PropDocs<BreadcrumbsEllipsisOwnProps> = {
  label: {
    type: "string",
    default: '"More pages"',
    description: "Accessible name of the pages it stands for.",
  },
};

const paginationOwnProps: PropDocs<PaginationOwnProps> = {
  label: {
    type: "string",
    default: '"Pagination"',
    description: "Accessible name of the navigation landmark.",
  },
};

const paginationLinkProps: PropDocs<PaginationLinkOwnProps> = {
  current: {
    type: "boolean",
    description: 'Marks the current page: aria-current="page", in the outline style.',
  },
  disabled: {
    type: "boolean",
    description:
      'Dims the link and takes it out of use: a plain <a> with no href, role="link", aria-disabled="true" and data-disabled. It ignores render and onClick, so your router\'s link can\'t navigate; put the page number, an aria-label and classes on PaginationLink itself, not on what you render. On a part rendered as a button, put disabled on the button instead.',
  },
};

const paginationStepProps: PropDocs<PaginationStepOwnProps> = {
  label: {
    type: "string",
    default: '"Previous" or "Next"',
    description: "Accessible name, and the text shown from the sm breakpoint up.",
  },
  disabled: {
    type: "boolean",
    description:
      "Dims the link and takes it out of use, as on PaginationLink: a plain <a> with no href that ignores render and onClick. The text comes from label: text, an aria-label or classes on what you render are lost when it is disabled. On a part rendered as a button, put disabled on the button instead.",
  },
};

const paginationEllipsisOwnProps: PropDocs<PaginationEllipsisOwnProps> = {
  label: {
    type: "string",
    default: '"More pages"',
    description: "Accessible name of the pages it stands for.",
  },
};

const paginationRangeProps: PropDocs<PaginationRangeOptions> = {
  page: { type: "number", description: "The current page, counting from 1." },
  pageCount: { type: "number", description: "How many pages there are." },
  siblings: {
    type: "number",
    default: "1",
    description: "How many pages to show on each side of the current one.",
  },
};

const scrollAreaProps = {
  "aria-label": {
    type: "string",
    description:
      "Names the scrolling element, which then is a region. Use aria-labelledby instead when a heading on the page names it.",
  },
  viewportRef: {
    type: "React.Ref<HTMLDivElement>",
    description: "A ref to the scrolling element, for scrolling it from code.",
  },
  onScroll: {
    type: "React.UIEventHandler<HTMLDivElement>",
    description:
      "Called as the content scrolls. The event's currentTarget is the scrolling element, so its scrollTop says how far.",
  },
} satisfies Partial<PropDocs<ScrollAreaProps>>;

const sliderOwnProps: PropDocs<SliderOwnProps> = {
  thumbLabels: {
    type: "readonly string[]",
    description:
      "An accessible name for each thumb, in order. Needed for every thumb of a range. One thumb can take its name from SliderLabel or aria-label instead.",
  },
  inputRef: {
    type: "React.Ref<HTMLInputElement>",
    description:
      "A ref to the first thumb's input, for moving the focus to the slider from code. ref is the root element, which can't take the focus.",
  },
};

const sliderProps = {
  value: {
    type: "number | readonly number[]",
    description:
      "The value. An array makes a range, with one thumb per entry. Use with onValueChange to control it.",
  },
  defaultValue: {
    type: "number | readonly number[]",
    description:
      "The starting value, when you do not control it. The slider goes back to it when its form resets, unless it is being dragged at that moment.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description:
      "Called with the new value as the user drags or presses a key: a number for one thumb, an array for a range.",
  },
  min: { type: "number", default: "0", description: "The lowest value." },
  max: { type: "number", default: "100", description: "The highest value." },
  step: { type: "number", default: "1", description: "How far one arrow key press moves a thumb." },
  largeStep: {
    type: "number",
    default: "10",
    description: "How far Page Up, Page Down and Shift with an arrow key move a thumb.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    description: "How SliderValue and the thumbs' value text write a number, such as a currency.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "The direction the slider runs.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Stops the thumbs from being moved. A disabled Fieldset around it does so only when the slider is in a Field, and a native disabled fieldset never does: pass disabled here or to its Field.",
  },
  name: {
    type: "string",
    description: "The name the value is submitted under in a form.",
  },
} satisfies Partial<PropDocs<SliderProps>>;

const selectProps = {
  items: {
    type: "{ value, label }[]",
    description:
      "The options as data. The trigger shows the chosen option's label, and the list is not rendered until it opens.",
  },
  value: {
    type: "Value",
    description: "The chosen value. Use with onValueChange to control it.",
  },
  defaultValue: {
    type: "Value",
    description:
      "The starting value, when you do not control it. The Select goes back to it when its form resets.",
  },
  onValueChange: {
    type: "(value: Value | null, details) => void",
    description: "Called with the new value when the user chooses an option.",
  },
  multiple: {
    type: "boolean",
    default: "false",
    description:
      "Lets the user choose several options. value, defaultValue and onValueChange then hold an array, the trigger lists the chosen labels, and each value is submitted under name.",
  },
  itemToStringLabel: {
    type: "(value: Value) => string",
    description:
      "The text the trigger shows for a value that is an object. Without it the trigger shows JSON, unless the object is { value, label }: then it shows the label.",
  },
  itemToStringValue: {
    type: "(value: Value) => string",
    description:
      "What a form submits for a value that is an object. Without it the form submits JSON, unless the object is { value, label }: then it submits the value.",
  },
  isItemEqualToValue: {
    type: "(item: Value, value: Value) => boolean",
    default: "Object.is",
    description:
      "Tells whether an option is the chosen one. Pass it when value or defaultValue is an object that equals an option but is not the same object, as after a second request to an API.",
  },
  name: {
    type: "string",
    description: "The name the value is submitted under in a form.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Stops the user opening the list.",
  },
} satisfies Partial<PropDocs<SelectProps>>;

const selectTriggerProps: PropDocs<Pick<SelectTriggerProps, "size">> = {
  size: {
    type: '"sm" | "md" | "default" | "lg"',
    default: '"md"',
    description:
      'The height, the same as Button\'s: 32, 40 or 44 pixels. "default" is another name for "md", for code written for shadcn/ui. The options in the list stay the same size.',
  },
};

const selectContentProps = {
  alignItemWithTrigger: {
    type: "boolean",
    default: "true",
    description:
      "Lines the chosen option up with the trigger when opened with a mouse. Set false to open the list below the trigger.",
  },
  side: {
    ...sideRow("the list", "the trigger"),
    description:
      "Which side of the trigger the list opens on. Used when alignItemWithTrigger is false, or when the list can't line up with the trigger. A list opened by touch always uses it.",
  },
  sideOffset: sideOffsetRow("the list", "the trigger"),
  align: alignRow("the list", "the trigger", '"start"'),
  collisionPadding: collisionPaddingRow("the list"),
  container: containerRow("the list"),
} satisfies Partial<PropDocs<SelectContentProps>>;

const selectValueProps = {
  placeholder: {
    type: "ReactNode",
    description: "Shown while nothing is chosen.",
  },
} satisfies Partial<PropDocs<SelectValueProps>>;

const numberFieldOwnProps: PropDocs<NumberFieldOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height: 32, 40 or 44px, as Button's. The step buttons grow with it.",
  },
  decrementLabel: {
    type: "string",
    default: '"Decrease"',
    description: "Accessible name of the minus button.",
  },
  incrementLabel: {
    type: "string",
    default: '"Increase"',
    description: "Accessible name of the plus button.",
  },
  placeholder: {
    type: "string",
    description: "Shown while the input is empty. Show the form of an answer, not the label.",
  },
  autoComplete: {
    type: "string",
    default: '"off"',
    description: "What the browser may fill in: HTML's autocomplete.",
  },
  maxLength: {
    type: "number",
    description:
      "The most characters a person can type or paste. Signs and separators count, so leave room for them: 1,234 takes five. To limit the number, use max.",
  },
};

const numberFieldProps = {
  value: {
    type: "number | null",
    description: "The number. Use with onValueChange to control it.",
  },
  defaultValue: {
    type: "number",
    description: "The starting number, when you do not control it.",
  },
  onValueChange: {
    type: "(value: number | null, details) => void",
    description: "Called with the new number, or null when the input is empty.",
  },
  min: {
    type: "number",
    description: "The smallest number. The minus button is disabled there.",
  },
  max: {
    type: "number",
    description: "The largest number. The plus button is disabled there.",
  },
  step: {
    type: 'number | "any"',
    default: "1",
    description: "Amount added or subtracted by the buttons and the arrow keys.",
  },
  largeStep: {
    type: "number",
    default: "10",
    description: "How far Shift with an arrow key moves the value.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    description: 'How the number is written, for example { style: "currency", currency: "USD" }.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The locale the number is formatted and read in. Defaults to the browser's.",
  },
  name: {
    type: "string",
    description: "The name the value is submitted under in a form.",
  },
  autoFocus: {
    type: "boolean",
    description: "Puts the focus in the input when the field appears.",
  },
  inputMode: {
    type: '"numeric" | "decimal" | "text"',
    default: '"numeric"',
    description:
      'Which keyboard a phone shows. On iOS the default is "decimal", or "text" when the number may be negative.',
  },
  inputRef: {
    type: "Ref<HTMLInputElement>",
    description:
      "The ref that focuses the field from code: give a form library this one. ref is the root's, which can't take the focus.",
  },
} satisfies Partial<PropDocs<NumberFieldProps>>;

const comboboxProps = {
  items: {
    type: "Value[]",
    description:
      "The options as data. Typing filters them, and the list function child renders each one.",
  },
  value: {
    type: "Value | null",
    description:
      "The chosen value, or null for none. A list of values with multiple. Use with onValueChange to control it.",
  },
  defaultValue: {
    type: "Value | null",
    description:
      "The starting value, when you do not control it. When its form resets, it goes back to this.",
  },
  onValueChange: {
    type: "(value: Value | null, details) => void",
    description:
      "Called with the new value when the user chooses an option, and with null when the choice is cleared.",
  },
  multiple: {
    type: "boolean",
    default: "false",
    description:
      "Lets the user choose several options. The field doesn't show them: see Several values.",
  },
  itemToStringLabel: {
    type: "(value: Value) => string",
    description:
      "The text of an object: what the field shows and what typing is matched with. Not needed for { value, label }.",
  },
  itemToStringValue: {
    type: "(value: Value) => string",
    description: "What a form submits for an object. Not needed for { value, label }.",
  },
  isItemEqualToValue: {
    type: "(item: Value, value: Value) => boolean",
    description:
      "Whether an option is the chosen one. By default an object must be the very same one, so pass this when the value comes from elsewhere than items.",
  },
  limit: {
    type: "number",
    default: "-1",
    description:
      "The most options the list shows at once. Typing finds the others. -1 shows every match.",
  },
  autoHighlight: {
    type: "boolean",
    default: "true",
    description:
      "Highlights the first match while the user types, so that Enter takes it. With false, Enter takes nothing until the arrow keys or the mouse have highlighted an option.",
  },
  name: {
    type: "string",
    description: "The name the value is submitted under in a form.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "Whether something must be chosen before a form is submitted.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Whether the choice is fixed. The list still opens, and a form submits the value.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Whether the whole control is unavailable, buttons included. A form leaves its value out.",
  },
} satisfies Partial<PropDocs<ComboboxProps>>;

const comboboxContentProps = {
  side: sideRow("the list", "the input"),
  sideOffset: { ...sideOffsetRow("the list", "the input"), default: "6" },
  collisionPadding: collisionPaddingRow("the list"),
  container: containerRow("the list"),
} satisfies Partial<PropDocs<ComboboxContentProps>>;

const comboboxInputProps: PropDocs<
  Pick<ComboboxInputProps, "size" | "showClear" | "clearLabel" | "triggerLabel">
> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The height, the same as Button's: 32, 40 or 44 pixels. The options in the list stay the same size.",
  },
  showClear: {
    type: "boolean",
    default: "false",
    description: "Shows a button that clears the choice. With multiple, it clears them all.",
  },
  clearLabel: {
    type: "string",
    default: '"Clear selection"',
    description: "Accessible name of the clear button.",
  },
  triggerLabel: {
    type: "string",
    default: '"Show options"',
    description: "Accessible name of the button that opens the list.",
  },
};

const cardProps = {
  render: renderRow,
  className: classNameRow,
} satisfies Partial<PropDocs<CardProps>>;

const avatarProps = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The avatar's size: 32, 40 or 48 px.",
  },
} satisfies Partial<PropDocs<AvatarProps>>;

const avatarImageProps = {
  src: {
    type: "string",
    description: "The picture's address. The picture is drawn only once it has loaded.",
  },
  alt: {
    type: "string",
    description: "The person's name, or an empty string when the name is next to the avatar.",
  },
} satisfies Partial<PropDocs<AvatarImageProps>>;

const avatarFallbackProps = {
  delay: {
    type: "number",
    default: "0",
    description:
      "How long to wait before showing the fallback, in milliseconds. A delay stops the initials flashing before a picture that loads fast.",
  },
} satisfies Partial<PropDocs<AvatarFallbackProps>>;

const avatarGroupProps = {
  render: renderRow,
  className: {
    ...classNameRow,
    description:
      "Classes added after the component's own, so yours win. On a card, pass [&>*]:ring-card so the gaps match it.",
  },
} satisfies Partial<PropDocs<AvatarGroupProps>>;

const badgeProps: PropDocs<BadgeOwnProps> = {
  variant: {
    type: '"default" | "secondary" | "outline" | "info" | "success" | "warning" | "error"',
    default: '"default"',
    description:
      "The look. The four statuses use the same colours as Alert; outline draws only a border. A failure is error here: destructive is the look of a Button or MenuItem that deletes something.",
  },
};

const tableProps = {
  render: renderRow,
  className: classNameRow,
} satisfies Partial<PropDocs<TableProps>>;

const tableRowProps: Record<string, PropRow> = {
  "data-selected": {
    type: "boolean",
    default: "false",
    description:
      'Gives a selected row a background, as data-state="selected" does in code written for shadcn/ui. The fill is faint, so keep a checkbox in the row as the sign.',
  },
};

const tableHeadProps: PropDocs<TableHeadOwnProps> = {
  sort: {
    type: '"ascending" | "descending"',
    description:
      "How this column is sorted, when it is the sorted one. Sets aria-sort. Leave it out on every other column.",
  },
};

const tableSortButtonProps = {
  render: renderRow,
  className: classNameRow,
} satisfies Partial<PropDocs<TableSortButtonProps>>;

const kbdProps = {
  render: renderRow,
  className: classNameRow,
} satisfies Partial<PropDocs<KbdProps>>;

const separatorProps = {
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description:
      "The direction the line runs. Horizontal fills the width, and vertical fills the height of its flex row.",
  },
} satisfies Partial<PropDocs<SeparatorProps>>;

const progressProps = {
  value: {
    type: "number | null",
    description:
      "How far the task has got. null shows a bar that slides, for a task whose length isn't known.",
  },
  min: {
    type: "number",
    default: "0",
    description: "The value at which the bar is empty.",
  },
  max: {
    type: "number",
    default: "100",
    description: "The value at which the bar is full.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    description:
      "How ProgressValue and the value read by screen readers are formatted. Without it, both are the percentage of the way from min to max. With it, the value itself is written, so a percent style needs values from 0 to 1 and max={1}.",
  },
} satisfies Partial<PropDocs<ProgressProps>>;

const progressValueProps = {
  children: {
    type: "(formattedValue, value) => ReactNode",
    description: "Replaces the formatted value with what the function returns.",
  },
} satisfies Partial<PropDocs<ProgressValueProps>>;

const spinnerProps: PropDocs<SpinnerOwnProps> = {
  label: {
    type: "string",
    default: '"Loading"',
    description: 'Text a screen reader reads for the spinner. Default "Loading".',
  },
};

const skeletonProps = {
  render: renderRow,
  className: classNameRow,
} satisfies Partial<PropDocs<SkeletonProps>>;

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
};

const toasterProps: PropDocs<ToasterOwnProps & Pick<ToasterProps, "className">> = {
  position: {
    type: '"top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right"',
    default: '"bottom-right"',
    description:
      "Where the toasts stack, and the edge they slide in from and are swiped away toward.",
  },
  limit: {
    type: "number",
    default: "3",
    description:
      "The most toasts on screen at once. The newest show; an older one comes back if a newer one closes before its time is up.",
  },
  timeout: {
    type: "number",
    default: "5000",
    description:
      "Milliseconds before a toast goes away. 0 keeps toasts until they are closed. A toast with an action stays until it is used or closed, unless it has a timeout of its own.",
  },
  label: {
    type: "string",
    default: '"Notifications"',
    description: "The landmark's accessible name.",
  },
  closeLabel: {
    type: "string",
    default: '"Close"',
    description: "The accessible name of each toast's close button.",
  },
  container: containerRow("the viewport that holds the toasts"),
  className: {
    type: "string",
    description: "Added to the viewport that holds the toasts, after the defaults.",
  },
};

const toastOptionsProps: PropDocs<ToastOptions> = {
  description: {
    type: "ReactNode | Error",
    description:
      "A line of detail under the title. Here, as the title and as the error of toast.promise, an Error shows its message.",
  },
  action: {
    type: "{ label: ReactNode; onClick: () => void }",
    description:
      "A button that runs onClick once, then closes the toast. Without a timeout, the toast stays until it is used or closed. When more than the Toaster's limit are open, the oldest are out of sight until newer ones close.",
  },
  timeout: {
    type: "number",
    description:
      "Milliseconds before this toast goes away. 0 keeps it until it is closed. Defaults to 0 with an action, and otherwise to the Toaster's.",
  },
  priority: {
    type: '"low" | "high"',
    default: '"low"',
    description: 'A "high" toast is read at once. toast.error makes its toasts high.',
  },
  id: {
    type: "string",
    description: "Showing a toast with the id of one that is on screen replaces it in place.",
  },
  onClose: { type: "() => void", description: "Called when the toast closes." },
};

const alertDialogProps: PropDocs<Pick<AlertDialogProps, "open" | "defaultOpen" | "onOpenChange">> =
  {
    open: {
      type: "boolean",
      description: "Whether it is open. Use with onOpenChange to control it.",
    },
    defaultOpen: {
      type: "boolean",
      default: "false",
      description: "Whether it starts open, when you do not control it.",
    },
    onOpenChange: {
      type: "(open: boolean, details) => void",
      description: "Called when it opens or closes.",
    },
  };

const alertDialogContentProps: PropDocs<Pick<AlertDialogContentProps, "container">> = {
  container: containerRow("the alert dialog"),
};

const drawerProps: PropDocs<Pick<DrawerProps, "side" | "open" | "defaultOpen" | "onOpenChange">> = {
  side: {
    type: '"top" | "right" | "bottom" | "left"',
    default: '"right"',
    description: "The edge it slides in from, and the way it is swiped away.",
  },
  open: {
    type: "boolean",
    description: "Whether it is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it starts open, when you do not control it.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when it opens or closes.",
  },
};

const drawerContentProps: PropDocs<
  Pick<DrawerContentProps, "showCloseButton" | "closeLabel" | "container">
> = {
  showCloseButton: {
    type: "boolean",
    default: "true",
    description:
      "Shows an icon button that closes the drawer, in the top-right corner (top-left in right-to-left text).",
  },
  closeLabel: {
    type: "string",
    default: '"Close"',
    description: "The close button's accessible name. Translate it for your language.",
  },
  container: containerRow("the drawer"),
};

const popoverProps: PropDocs<
  Pick<PopoverProps, "open" | "defaultOpen" | "onOpenChange" | "modal">
> = {
  open: {
    type: "boolean",
    description: "Whether it is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it starts open, when you do not control it.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when it opens or closes.",
  },
  modal: {
    type: 'boolean | "trap-focus"',
    default: "false",
    description:
      'true blocks outside presses and scrolling while it is open; "trap-focus" leaves the page in use. Both keep Tab inside only when the popover has a PopoverClose: without one, Tab leaves and the popover closes.',
  },
};

const popoverTriggerProps: PropDocs<Pick<PopoverTriggerProps, "openOnHover" | "delay">> = {
  openOnHover: {
    type: "boolean",
    default: "false",
    description: "Also opens it when the pointer rests on the trigger.",
  },
  delay: {
    type: "number",
    default: "300",
    description: "How long the pointer rests on the trigger before it opens, in milliseconds.",
  },
};

const popoverContentProps: PropDocs<
  Pick<PopoverContentProps, "side" | "sideOffset" | "align" | "collisionPadding" | "container">
> = {
  side: {
    ...sideRow("the popover", "the trigger"),
    description:
      'Which side of the trigger the popover opens on. "left" and "right" suit wide screens: a phone has little room beside the trigger.',
  },
  sideOffset: sideOffsetRow("the popover", "the trigger"),
  align: alignRow("the popover", "the trigger"),
  collisionPadding: collisionPaddingRow("the popover"),
  container: containerRow("the popover"),
};

const tooltipProviderProps: PropDocs<
  Pick<TooltipProviderProps, "delay" | "closeDelay" | "timeout">
> = {
  delay: {
    type: "number",
    description:
      "How long the pointer rests on a trigger before its tooltip opens, in milliseconds. A trigger's own delay wins.",
  },
  closeDelay: {
    type: "number",
    description:
      "How long a tooltip stays after the pointer leaves, in milliseconds. A trigger's own closeDelay wins.",
  },
  timeout: {
    type: "number",
    default: "400",
    description:
      "How long after one tooltip closes the next opens at once, in milliseconds. This is what makes a row of tooltips feel like one.",
  },
};

const tooltipProps: PropDocs<
  Pick<TooltipProps, "open" | "defaultOpen" | "onOpenChange" | "disabled">
> = {
  open: {
    type: "boolean",
    description: "Whether it is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it starts open, when you do not control it.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when it opens or closes.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Stops it opening. The trigger itself stays enabled.",
  },
};

const tooltipTriggerProps: PropDocs<Pick<TooltipTriggerProps, "delay" | "closeDelay">> = {
  delay: {
    type: "number",
    default: "600",
    description:
      "How long the pointer rests on the trigger before it opens, in milliseconds. Wins over the provider's.",
  },
  closeDelay: {
    type: "number",
    default: "0",
    description:
      "How long it stays after the pointer leaves, in milliseconds. Wins over the provider's.",
  },
};

const tooltipContentProps: PropDocs<
  Pick<TooltipContentProps, "side" | "sideOffset" | "align" | "container">
> = {
  side: sideRow("the tooltip", "the trigger", '"top"'),
  sideOffset: { ...sideOffsetRow("the tooltip", "the trigger"), default: "8" },
  align: alignRow("the tooltip", "the trigger"),
  container: containerRow("the tooltip"),
};

const previewCardProps: PropDocs<Pick<PreviewCardProps, "open" | "defaultOpen" | "onOpenChange">> =
  {
    open: {
      type: "boolean",
      description: "Whether it is open. Use with onOpenChange to control it.",
    },
    defaultOpen: {
      type: "boolean",
      default: "false",
      description: "Whether it starts open, when you do not control it.",
    },
    onOpenChange: {
      type: "(open: boolean, details) => void",
      description: "Called when it opens or closes.",
    },
  };

const previewCardTriggerProps: PropDocs<
  Pick<PreviewCardTriggerProps, "href" | "delay" | "closeDelay">
> = {
  href: {
    type: "string",
    description: "Where the link goes. The card previews this page.",
  },
  delay: {
    type: "number",
    default: "600",
    description: "How long the pointer rests on the link before the card opens, in milliseconds.",
  },
  closeDelay: {
    type: "number",
    default: "300",
    description: "How long the card stays after the pointer leaves, in milliseconds.",
  },
};

const previewCardContentProps: PropDocs<
  Pick<PreviewCardContentProps, "side" | "sideOffset" | "align" | "container">
> = {
  side: {
    ...sideRow("the preview card", "the link"),
    description:
      'Which side of the link the preview card opens on. "left" and "right" suit wide screens: a phone has little room beside the link.',
  },
  sideOffset: sideOffsetRow("the preview card", "the link"),
  align: alignRow("the preview card", "the link"),
  container: containerRow("the preview card"),
};

const menuProps: PropDocs<Pick<MenuProps, "open" | "defaultOpen" | "onOpenChange" | "modal">> = {
  open: {
    type: "boolean",
    description: "Whether it is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it starts open, when you do not control it.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when it opens or closes.",
  },
  modal: {
    type: "boolean",
    default: "true",
    description:
      "Whether the rest of the page is locked while it is open. Pass false to let the page keep scrolling and take presses.",
  },
};

const menuTriggerProps: PropDocs<Pick<MenuTriggerProps, "openOnHover" | "delay">> = {
  openOnHover: {
    type: "boolean",
    default: "false",
    description: "Also opens it when the pointer rests on the trigger.",
  },
  delay: {
    type: "number",
    default: "100",
    description: "How long the pointer rests on the trigger before it opens, in milliseconds.",
  },
};

/** A row of MenuContent whose default is another one inside a MenuSub. */
const inSubmenu = (row: PropRow, defaultValue: string): PropRow => ({
  ...row,
  description: `${row.description} In a submenu the default is ${defaultValue}.`,
});

const menuContentProps: PropDocs<
  Pick<
    MenuContentProps,
    "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding" | "container"
  >
> = {
  side: inSubmenu(sideRow("the menu", "the trigger"), '"inline-end"'),
  sideOffset: sideOffsetRow("the menu", "the trigger"),
  align: inSubmenu(alignRow("the menu", "the trigger"), '"start"'),
  alignOffset: alignOffsetRow("the menu"),
  collisionPadding: collisionPaddingRow("the menu"),
  container: containerRow("the menu"),
};

const contextMenuProps: PropDocs<Pick<ContextMenuProps, "open" | "defaultOpen" | "onOpenChange">> =
  {
    open: {
      type: "boolean",
      description: "Whether the menu is open. Use with onOpenChange to control it.",
    },
    defaultOpen: {
      type: "boolean",
      default: "false",
      description: "Whether it starts open, when you do not control it.",
    },
    onOpenChange: {
      type: "(open: boolean, details) => void",
      description: "Called when it opens or closes.",
    },
  };

const contextMenuContentProps: PropDocs<
  Pick<ContextMenuContentProps, "side" | "align" | "collisionPadding" | "container">
> = {
  side: sideRow("the menu", "the pointer"),
  align: alignRow("the menu", "the pointer", '"start"'),
  collisionPadding: collisionPaddingRow("the menu"),
  container: containerRow("the menu"),
};

const menuItemProps: PropDocs<
  Pick<MenuItemProps, "variant" | "onClick" | "closeOnClick" | "disabled">
> = {
  variant: {
    type: '"default" | "destructive"',
    default: '"default"',
    description:
      'How the item looks. "destructive" colours it red, for an action that removes something.',
  },
  onClick: {
    type: "(event) => void",
    description: "Called when the item is chosen, by a press or by Enter or Space.",
  },
  closeOnClick: {
    type: "boolean",
    default: "true",
    description: "Whether choosing the item closes the menu.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Dims the item, which can't be chosen. The arrow keys still stop at it, so that a screen reader can read it.",
  },
};

const menuLinkItemProps: PropDocs<Pick<MenuLinkItemProps, "href" | "closeOnClick">> = {
  href: {
    type: "string",
    description: "The address of the page it goes to.",
  },
  closeOnClick: {
    type: "boolean",
    default: "true",
    description: "Whether choosing the item closes the menu.",
  },
};

const menuCheckboxItemProps: PropDocs<
  Pick<MenuCheckboxItemProps, "checked" | "defaultChecked" | "onCheckedChange" | "closeOnClick">
> = {
  checked: {
    type: "boolean",
    description: "Whether it is checked. Use with onCheckedChange to control it.",
  },
  defaultChecked: {
    type: "boolean",
    default: "false",
    description: "Whether it starts checked, when you do not control it.",
  },
  onCheckedChange: {
    type: "(checked: boolean, details) => void",
    description: "Called when it is checked or unchecked.",
  },
  closeOnClick: {
    type: "boolean",
    default: "false",
    description: "Whether choosing the item closes the menu.",
  },
};

const menuRadioGroupProps: PropDocs<
  Pick<MenuRadioGroupProps, "value" | "defaultValue" | "onValueChange">
> = {
  value: {
    type: "string",
    description: "The chosen item's value. Use with onValueChange to control it.",
  },
  defaultValue: {
    type: "string",
    description: "The value chosen at first, when you do not control it.",
  },
  onValueChange: {
    type: "(value: string, details) => void",
    description: "Called when another item is chosen.",
  },
};

const dialogContentProps: PropDocs<
  Pick<DialogContentProps, "showCloseButton" | "closeLabel" | "container">
> = {
  showCloseButton: {
    type: "boolean",
    default: "true",
    description:
      "Shows an icon button that closes the dialog, in the top-right corner (top-left in right-to-left text).",
  },
  closeLabel: {
    type: "string",
    default: '"Close"',
    description: "The close button's accessible name. Translate it for your language.",
  },
  container: containerRow("the dialog"),
};

const gradientTextProps: PropDocs<GradientTextOwnProps> = {
  colors: {
    type: "readonly string[]",
    default: "the theme's glows",
    description:
      "Colours of the gradient, in order; it loops back to the first. Check each keeps 4.5:1 on your background.",
  },
  duration: {
    type: "number",
    default: "6",
    description:
      "Seconds for one pass of the gradient. A bigger number is slower. Another number while it moves puts the gradient in another place. To stop it, use paused.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description:
      "Holds the gradient where it is; it goes on from there. Set it from the start for a still gradient.",
  },
};

const auroraProps: PropDocs<AuroraOwnProps> = {
  colors: {
    type: "readonly [string, string, string]",
    default: "the theme's glows",
    description: "One colour per layer of light.",
  },
  speed: {
    type: "number",
    default: "1",
    description:
      "Drift speed: 2 is twice as fast, and 0 or less holds the light where it is. At 1 a cycle takes 20 seconds. Another speed while the light moves puts it in another place.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Holds the light where it is; it goes on from there.",
  },
  blur: {
    type: "number",
    default: "80",
    description: "Softness of the light, in pixels. Lower it if scrolling feels heavy.",
  },
};

/** The note Dialog, Alert Dialog and Drawer share, about the description each has. */
const descriptionNote = (part: string) => ({
  id: "description",
  title: "Lists in the description",
  text: `${part} is a paragraph, so a list or a second paragraph inside it is invalid HTML. For those, give it \`render={<div />}\`.`,
});

/** The theme's chart colours, for an app whose own are too faint. */
export const chartColoursCode = `:root {
  --chart-1: oklch(0.5 0.22 265);
  --chart-2: oklch(0.59 0.17 38);
  --chart-3: oklch(0.65 0.13 82);
  --chart-4: oklch(0.6 0.09 195);
  --chart-5: oklch(0.42 0.14 330);
}

.dark {
  --chart-1: oklch(0.7 0.16 265);
  --chart-2: oklch(0.72 0.15 38);
  --chart-3: oklch(0.87 0.14 90);
  --chart-4: oklch(0.8 0.1 190);
  --chart-5: oklch(0.6 0.15 330);
}`;

/** The note every chart page ends its notes with. */
export const chartColoursNote = {
  id: "chart-colours",
  title: "Chart colours",
  text: "Charts draw their series in five colour tokens, `--chart-1` to `--chart-5`. The Glowyx theme sets each one in light and dark mode at a contrast of 3:1 or more against the card, background and popover colours, and adding a chart brings them. If your app already defines shadcn's chart tokens, the CLI keeps yours. shadcn/ui's default chart colours are greys, and some are too faint for charts: put the ones below in their place, or check each of yours at 3:1 against the surface your charts sit on. Charts need whole colours, such as `hsl(12 76% 61%)`, in these variables and in `--muted-foreground`. A theme that came from Tailwind CSS v3 may hold bare numbers, such as `12 76% 61%`, which leave the charts without colours: move `hsl()` from `@theme` into the variables.",
  code: chartColoursCode,
  lang: "css" as const,
};

/** The motion note Bar Chart and Donut Chart share, about the parts each draws. */
const chartMotionNote = (parts: "Bars" | "Segments") =>
  `${parts} change over 150 ms when the data changes, and at once with reduced motion.`;

/** For Toggle and Toggle Group. */
const pressedColourNote = {
  id: "pressed-colour",
  title: "The colour of a pressed toggle",
  text: "A pressed toggle takes its border and its fill from `--primary`. A light brand colour, such as yellow, hardly shows on a light page: use a darker `--primary` there, or add `data-pressed:border-foreground` to the toggles. A pressed fill of your own needs the same colour under the pointer and while it is held down: `data-pressed:bg-green-700 data-pressed:hover:bg-green-700 data-pressed:active:bg-green-700`.",
};

/** A chart page's "Size and layout" note: its own size, what charts share, and its own right-to-left. */
const layoutNote = (size: string, rightToLeft: string) => ({
  id: "layout",
  title: "Size and layout",
  text: `${size} A chart lays itself out by its own width, not the screen's, so a chart in a narrow card behaves as it does on a phone. Because of that it takes no width from its content, and shrinks to nothing where only the content would give it one: in a flex row, in a flex column with \`items-center\`, and in a grid with \`place-items-center\`. There, give it \`w-full\` or a width, or \`flex-1\` in a row. ${rightToLeft}`,
});

/** The rows charts share. A table that lists its rows in its props' own order names each one, rather than spreading them. */
const chartRows = {
  label: {
    type: "string",
    description:
      "Accessible name of the chart, and of its keyboard slider and table where it has them.",
  },
  description: {
    type: "string",
    description: "What the chart shows, read after its name.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    description:
      'How values are written as text, such as { style: "currency", currency: "USD" }. They are rounded as Intl.NumberFormat does by default, which writes 0.09% as 0%: for shares below 1%, pass { style: "percent", maximumFractionDigits: 2 }.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description:
      "The language numbers are written in. Without it they are in US English until the page hydrates, then in the visitor's language. Pass it to keep numbers in one language from the first paint.",
  },
  indexLabel: {
    type: "string",
    default: "the index field's name",
    description: "Header of the table's first column.",
  },
  emptyLabel: {
    type: "string",
    default: '"No data"',
    description: "Text shown, and read, when there is no data.",
  },
  noValueLabel: {
    type: "string",
    default: '"No data"',
    description: "Text shown, and read, for a missing value.",
  },
} satisfies Record<string, PropRow>;

const lineChartProps = {
  data: {
    type: "readonly T[]",
    description:
      "One row per point, in the order they are drawn. The chart never sorts. It is built for up to a few hundred rows, so aggregate larger data first.",
  },
  index: {
    type: "LabelKey<T>",
    description:
      "The text or number field that names each row: shown as written on the x axis, in the tooltip and in the table. Format dates yourself, because there is no time scale.",
  },
  series: {
    type: "LineChartSeries[]",
    description:
      "The number fields to draw, one line each, up to five. Their order sets the legend, the colours and the line styles. Past five they repeat, and the chart gets hard to read. In TypeScript, write as const after a list you keep in a constant.",
  },
  label: chartRows.label,
  description: chartRows.description,
  curve: {
    type: '"smooth" | "linear"',
    default: '"smooth"',
    description:
      "smooth passes through every point without overshooting; linear joins them with straight lines.",
  },
  legend: {
    type: "boolean",
    default: "more than one series",
    description: "Shows the series' names above the plot.",
  },
  format: chartRows.format,
  axisFormat: {
    type: "Intl.NumberFormatOptions",
    default: "format, with the decimals the ticks need",
    description:
      "How the y axis writes its ticks. By default numbers and money are compact, such as $1.5K, and units and percentages are written out.",
  },
  locale: chartRows.locale,
  indexLabel: chartRows.indexLabel,
  noValueLabel: chartRows.noValueLabel,
  emptyLabel: chartRows.emptyLabel,
} satisfies PropDocs<LineChartOwnProps<object>>;

const lineChartSeriesProps = {
  key: { type: "string", description: "The number field this series draws." },
  label: {
    type: "string",
    description:
      "Its name in the legend, the tooltip and the table, and in what screen readers read for each value.",
  },
  color: {
    type: "string",
    default: "var(--chart-<n>)",
    description:
      "Any CSS colour. Keep it at a contrast of 3:1 against the surface the chart sits on.",
  },
  area: {
    type: "boolean",
    default: "false",
    description: "Fills the area under the line, fading to its base.",
  },
} satisfies PropDocs<LineChartSeries>;

const barChartProps = {
  data: {
    type: "readonly T[]",
    description:
      "One row per category, drawn as one bar for each series, in the order given. The chart never sorts. Columns need room: about 3px a row for one series, 8px for two and 12px for three, which fits 80, 30 or 20 rows on a phone. With less, bars cover each other, so aggregate the data first or use Line Chart.",
  },
  index: {
    ...lineChartProps.index,
    description:
      "The text or number field that names each row: shown as written on the x axis, in the tooltip and in the table, or beside its bars in a horizontal chart. Format dates yourself, because there is no time scale.",
  },
  series: {
    type: "ChartSeries[]",
    description:
      "The number fields to draw, one bar in each group, up to three. Their order sets the legend, the colours and the fills. Past three they repeat, and the chart gets hard to read. In TypeScript, write as const after a list you keep in a constant.",
  },
  label: chartRows.label,
  description: chartRows.description,
  orientation: {
    type: '"vertical" | "horizontal"',
    default: '"vertical"',
    description:
      "Columns over categories or time, or horizontal rows for ranked items with long names.",
  },
  legend: lineChartProps.legend,
  format: chartRows.format,
  axisFormat: {
    ...lineChartProps.axisFormat,
    description: `${lineChartProps.axisFormat.description} Vertical only.`,
  },
  locale: chartRows.locale,
  indexLabel: {
    ...chartRows.indexLabel,
    description: "Header of the table's first column. Vertical only.",
  },
  noValueLabel: chartRows.noValueLabel,
  emptyLabel: chartRows.emptyLabel,
} satisfies PropDocs<BarChartOwnProps<object>>;

const barChartSeriesProps = {
  key: lineChartSeriesProps.key,
  label: lineChartSeriesProps.label,
  color: lineChartSeriesProps.color,
} satisfies PropDocs<ChartSeries>;

const donutChartProps = {
  data: {
    type: "readonly T[]",
    description:
      "One row per segment, drawn clockwise from the top in the order given. The chart never sorts. Zero, negative and missing values are listed but not drawn, and the total leaves them out.",
  },
  index: {
    type: "LabelKey<T>",
    description: "The text or number field that names each segment.",
  },
  series: {
    type: "{ key, label }",
    description:
      "The number field, and its column header in the legend. In TypeScript, write as const after an object you keep in a constant.",
  },
  label: chartRows.label,
  description: chartRows.description,
  colors: {
    type: "readonly string[]",
    default: "chart-1 to chart-5",
    description:
      "A colour for each row of data, in order: a row keeps its own when another isn't drawn. A shorter list goes to the segments as drawn and starts again past its end, as the default does past five segments.",
  },
  maxSegments: {
    type: "number",
    default: "5",
    description:
      "How many segments to draw before the rest, the smallest, merge into Other. A single one left over keeps its name and comes last. Above five, pass more colors too, because the default ones start again.",
  },
  otherLabel: {
    type: "string",
    default: '"Other"',
    description:
      "Text shown, and read, for the merged segment. Give it another name when your data has an Other of its own.",
  },
  totalLabel: {
    type: "string",
    default: '"Total"',
    description:
      "Text shown, and read, for the total. Keep it to a few words: a longer one is drawn smaller to stay inside the ring.",
  },
  shareLabel: {
    type: "string",
    default: '"Share"',
    description: "Text read as the share column's header.",
  },
  format: {
    ...chartRows.format,
    description: `${chartRows.format.description} A long total is drawn smaller to stay inside the ring, so with large amounts leave out the cents or add notation: "compact".`,
  },
  locale: chartRows.locale,
  indexLabel: chartRows.indexLabel,
  noValueLabel: chartRows.noValueLabel,
  emptyLabel: chartRows.emptyLabel,
} satisfies PropDocs<DonutChartOwnProps<object>>;

const donutChartSeriesProps = {
  key: { type: "string", description: "The number field this series draws." },
  label: { type: "string", description: "Its name, read as the header of the value column." },
} satisfies PropDocs<DonutChartOwnProps<object>["series"]>;

const sparklineProps: PropDocs<SparklineOwnProps> = {
  data: {
    type: "readonly (number | null)[]",
    description: "The values, oldest first. null leaves a gap.",
  },
  label: {
    type: "string",
    description:
      "Accessible name. With it, the sparkline is an image named by it, and aria-label or aria-labelledby does the same. With none of them it is hidden as decoration, so say the trend in text beside it.",
  },
  area: {
    type: "boolean",
    default: "false",
    description: "Fills a soft glow under the line.",
  },
  color: {
    type: "string",
    default: "var(--chart-1)",
    description: "Any CSS colour.",
  },
};

const pausesNote =
  "It pauses while it is off-screen or the tab is hidden, and stays still when the visitor has asked their system for reduced motion. A button that sets paused lets people stop it themselves.";

export const componentDocs: ComponentDoc[] = [
  {
    slug: "button",
    title: "Button",
    description:
      "A button in six variants, three heights and four icon sizes, with a loading state that keeps focus and its name.",
    category: "forms",
    registryName: "button",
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
    keyboard: [{ keys: "Enter or Space", action: "Activates the button." }],
    accessibility:
      'Renders a native button with type="button". While loading it stays focusable and sets aria-busy. Name an icon button with an aria-label, or with text in an sr-only span: both stay while it loads.',
    motion: "The loading spinner stops turning when reduced motion is on.",
  },
  {
    slug: "input",
    title: "Input",
    description: "A text field with a visible focus ring and an invalid state.",
    category: "forms",
    registryName: "input",
    imports: ["Field", "FieldLabel", "Input"],
    usage:
      'export function EmailField() {\n  return (\n    <Field>\n      <FieldLabel>Email</FieldLabel>\n      <Input type="email" autoComplete="email" />\n    </Field>\n  );\n}',
    examples: ["input-basic", "input-invalid"],
    props: [
      {
        component: "Input",
        rows: { ...inputOwnProps, ...inputProps },
        inherits: everyPropOf("input", "Base UI Input"),
      },
    ],
    accessibility:
      "Give every input a visible label. Put it in a Field with a FieldLabel: the label names the input, and a FieldDescription or FieldError is read after it. See Field.",
    motion:
      "The border and focus ring change over 150 ms. With reduced motion on, they change at once.",
  },
  {
    slug: "textarea",
    title: "Textarea",
    description: "A multi-line text field that can grow with its content.",
    category: "forms",
    registryName: "textarea",
    imports: ["Field", "FieldDescription", "FieldLabel", "Textarea"],
    usage:
      "export function MessageField() {\n  return (\n    <Field>\n      <FieldLabel>Message</FieldLabel>\n      <Textarea rows={4} />\n      <FieldDescription>We reply within one working day.</FieldDescription>\n    </Field>\n  );\n}",
    examples: ["textarea-basic", "textarea-auto-grow"],
    props: [
      {
        component: "Textarea",
        rows: { ...textareaOwnProps, ...textareaProps },
        inherits: everyPropOf("input", "Base UI Input"),
      },
    ],
    accessibility:
      "Label it like Input. autoGrow uses CSS field-sizing; in browsers without it, the field keeps its height and scrolls. Give it a max height so it cannot push the page down without limit.",
    motion:
      "The border and focus ring change over 150 ms. With reduced motion on, they change at once.",
  },
  {
    slug: "label",
    title: "Label",
    description: "A form label that dims when its control is disabled.",
    category: "forms",
    registryName: "label",
    imports: ["Input", "Label"],
    usage:
      'export function NameInput() {\n  return (\n    <div className="grid gap-1.5">\n      <Label htmlFor="name">Name</Label>\n      <Input id="name" />\n    </div>\n  );\n}',
    examples: ["label-basic"],
    props: [
      {
        component: "Label",
        rows: labelProps,
        inherits: renderNote("label"),
      },
    ],
    notes: [
      {
        id: "clickable-cards",
        title: "Clickable cards",
        text: "To make a whole card toggle its control, put `relative` on the card and `after:absolute after:inset-0` on the Label or FieldLabel. If the control has a `name`, also put `static` on the Label or Field that holds it. Otherwise only that part of the card takes the click.",
      },
    ],
    accessibility:
      "Use Label outside a Field. Inside a Field, use FieldLabel: it finds its control by itself. Put a sentence with links into one <span>: a label sets its parts side by side, so each link and each run of text would get a column of its own. If the sentence wraps, give the label items-start and the checkbox mt-px, so the box stays beside the first line.",
  },
  {
    slug: "field",
    title: "Field",
    description:
      "Wires a control to its label, description and error message, and groups controls in a fieldset.",
    category: "forms",
    registryName: "field",
    imports: ["Button", "Field", "FieldDescription", "FieldError", "FieldLabel", "Form", "Input"],
    clientUsage: true,
    usage:
      'export function Receipts() {\n  return (\n    <Form onFormSubmit={(values) => console.log(values.email)}>\n      <Field name="email">\n        <FieldLabel>Email</FieldLabel>\n        <Input type="email" required />\n        <FieldDescription>We send receipts here.</FieldDescription>\n        <FieldError>Enter your email address.</FieldError>\n      </Field>\n      <Button type="submit">Save</Button>\n    </Form>\n  );\n}',
    examples: ["field-basic", "field-error", "field-fieldset", "field-terms"],
    notes: [
      {
        id: "when-errors-show",
        title: "When an error shows",
        text: 'Put your Fields in a Form. On submit it checks every constraint, such as `required` or `type="email"`, shows the FieldError of each wrong Field and focuses the first. Its button needs `type="submit"`, because a Button is `type="button"` unless you say so.',
      },
      {
        id: "plain-form",
        title: "In a plain form",
        text: 'Without Form, a submit never shows a FieldError: people get only the browser\'s own message, and with `noValidate` they get none. `validationMode="onBlur"` shows a wrong value when the person leaves the field, and `"onChange"` shows it while they type. In both, a required field nobody has typed in still shows nothing.',
      },
      {
        id: "own-checks",
        title: "Your own checks",
        text: "Set `invalid` to show the FieldError yourself. A screen reader doesn't announce an error that appears this way: it is read only when the person comes back to the control. For what a server says after a submit, use the `errors` of Form, which a screen reader does read. Its page says how.",
      },
      {
        id: "long-descriptions",
        title: "Lists in a description",
        text: "FieldDescription is a paragraph, and HTML allows no list or second paragraph inside one. Pass `render={<div />}` for those.",
      },
      {
        id: "disabled-fieldset",
        title: "A disabled Fieldset",
        text: "`<Fieldset disabled>` stops the controls in it. Checkbox, Radio Group, Switch and Slider each need a Field around them for that: without one they can still be changed, though the form doesn't send them. A native `<fieldset disabled>` doesn't stop those four, in a Field or not.",
      },
    ],
    props: [
      { component: "Field", rows: fieldProps, inherits: everyPropOf("field", "Base UI Field") },
      {
        component: "FieldError",
        rows: fieldErrorProps,
        inherits: everyPropOf("field", "Base UI Field"),
      },
    ],
    accessibility:
      "FieldLabel names the control. FieldDescription and FieldError are read after its name. Only a Switch in a FieldItem needs help with that: give the FieldDescription an id and pass it to the Switch as aria-describedby. In a label that holds links, put the whole sentence in one span: see Label.",
  },
  {
    slug: "form",
    title: "Form",
    description:
      "A form that shows the error of every wrong field on submit and focuses the first.",
    category: "forms",
    registryName: "form",
    imports: ["Button", "Field", "FieldError", "FieldLabel", "Form", "Input"],
    clientUsage: true,
    usage:
      'export function SignUp() {\n  return (\n    <Form onFormSubmit={(values) => console.log(values.email)}>\n      <Field name="email">\n        <FieldLabel>Email</FieldLabel>\n        <Input type="email" required />\n        <FieldError>Enter your email address.</FieldError>\n      </Field>\n      <Button type="submit">Sign up</Button>\n    </Form>\n  );\n}',
    examples: ["form-basic", "form-server-errors", "form-reset", "form-react-action"],
    notes: [
      {
        id: "validation",
        title: "Checking on submit",
        text: 'On submit, each Field checks its constraints, such as `required` or `type="email"`, and its `validate` function. While one fails, nothing is sent: every wrong Field shows its FieldError, and the first wrong control gets the focus. After that a Field checks again at each change. A FieldError with no text of its own shows the browser\'s message, or what `validate` returns. The submit button needs `type="submit"`, because a Button is `type="button"` unless you say so. All this runs in the browser once the page has loaded, so check the values on your server too.',
      },
      {
        id: "values",
        title: "Reading the values",
        text: "`onFormSubmit` gets the values by the `name` of each Field, in the type its control holds: a number from Number Field, true or false from Checkbox. To let the browser or a React action send the form instead, leave `onFormSubmit` out. `onSubmit` runs only once every Field is right, too.",
      },
      {
        id: "server-errors",
        title: "Errors from a server",
        text: "When the reply comes, set `errors` to a new object with a message under the `name` of each wrong Field. The first of them gets the focus, so a screen reader reads its message. Don't clear `errors` when you submit: the focus moves only at the first change after a submit. A message goes away by itself once its Field changes, and until then the form isn't sent again. Don't set `invalid` on the Field for this: the error would show, but nothing would announce it, and the form can't be sent until you take `invalid` off. A message that belongs to no Field isn't shown: put that one in an Alert.",
      },
      {
        id: "own-messages",
        title: "Your own wording and a server's",
        text: "A server's message shows only in a FieldError with no text and no `match`. Text inside a FieldError takes the place of the server's, and one with `match` never shows for a server's error. To have your own wording as well, return it from the Field's `validate` and leave out `required`, whose message is the browser's: one empty FieldError then shows both. Pass `aria-required` to the control in its place.",
      },
      {
        id: "reset",
        title: "Resetting the form",
        text: "A reset button puts the values back but leaves the errors, and a server's error goes on blocking the form. To clear them as well, put the Fields in a `Fragment` with a `key`, and in `onReset` set `errors` to `{}` and change the `key`. The Reset example does that. Keep the button out of the `Fragment`, and don't put the `key` on the Form: the button would be replaced and lose the focus. Once the form has been submitted, its Fields go on being checked at each change, after a reset too. Don't do this in a form with a React action, which React resets after each action.",
      },
      {
        id: "react-actions",
        title: "React 19 form actions",
        text: "Give Form your action in its `action` prop, and what the action found wrong in its `errors` prop. After an action React puts the form back to its defaults, whether it saved or not. Return the values with the errors and pass them as the new `defaultValue` of each control (`defaultChecked` for a Checkbox or Switch), or what the person typed is gone. For some controls, such as Checkbox and Select, Base UI then warns in development that a default changed. You can ignore that here: the control starts again from the new one.",
      },
      {
        id: "shadcn-form",
        title: "If you have shadcn/ui's Form",
        text: "Its `form.tsx` wraps react-hook-form and shares this one's file name, so the CLI asks before it replaces yours. To keep yours, say no and import Form from `@base-ui/react/form` where you need this one: Field works in it the same way. What is missing is the spacing between the Fields, and the live region that says an error when the focus is in the wrong control already. With a React action, a server's error on a Radio Group or Checkbox Group that had an answer is lost too.",
      },
    ],
    props: [{ component: "Form", rows: formProps, inherits: everyPropOf("form", "Base UI Form") }],
    accessibility:
      "When a submit fails, a screen reader reads the first wrong control with its error, because the focus moves there. When the focus is there already, as after Enter in that field, a live region says the error. The other errors are read with their controls. The browser's own messages stay off.",
  },
  {
    slug: "checkbox",
    title: "Checkbox",
    description:
      "A checkbox with an indeterminate state, and a group a parent checkbox can check all at once.",
    category: "forms",
    registryName: "checkbox",
    imports: ["Checkbox", "Label"],
    usage:
      'export function EmailOptIn() {\n  return (\n    <Label>\n      <Checkbox name="updates" /> Email me about new components\n    </Label>\n  );\n}',
    examples: ["checkbox-basic", "checkbox-group", "checkbox-description", "checkbox-terms"],
    notes: [
      {
        id: "group-in-a-form",
        title: "A group in a form",
        text: "To send a group with a form, put a `name` on its Field: every checked value is sent under it.",
      },
    ],
    props: [
      {
        component: "Checkbox",
        rows: checkboxProps,
        inherits: everyPropOf("checkbox", "Base UI Checkbox"),
      },
      {
        component: "CheckboxGroup",
        rows: checkboxGroupProps,
        inherits: everyPropOf("checkbox-group", "Base UI Checkbox Group"),
      },
    ],
    keyboard: [{ keys: "Space", action: "Checks or unchecks the box." }],
    accessibility:
      "Name it with an enclosing Label or FieldLabel. When its text holds links, put the whole sentence in one span, or it breaks into columns. Indeterminate is read as mixed. Put a group in a Fieldset with a FieldsetLegend so the group has a name.",
    motion: "Colours change over 150 ms; at once with reduced motion.",
  },
  {
    slug: "radio-group",
    title: "Radio Group",
    description: "A set of options where only one can be chosen.",
    category: "forms",
    registryName: "radio-group",
    imports: [
      "Field",
      "FieldItem",
      "FieldLabel",
      "Fieldset",
      "FieldsetLegend",
      "RadioGroup",
      "RadioGroupItem",
    ],
    usage:
      'export function PlanPicker() {\n  return (\n    <Field>\n      <Fieldset render={<RadioGroup name="plan" defaultValue="pro" />}>\n        <FieldsetLegend>Plan</FieldsetLegend>\n        <FieldItem>\n          <FieldLabel>\n            <RadioGroupItem value="starter" /> Starter\n          </FieldLabel>\n        </FieldItem>\n        <FieldItem>\n          <FieldLabel>\n            <RadioGroupItem value="pro" /> Pro\n          </FieldLabel>\n        </FieldItem>\n      </Fieldset>\n    </Field>\n  );\n}',
    examples: ["radio-group-basic", "radio-group-description"],
    props: [
      {
        component: "RadioGroup",
        rows: radioGroupProps,
        inherits: everyPropOf("radio-group", "Base UI Radio Group"),
      },
      {
        component: "RadioGroupItem",
        rows: radioGroupItemProps,
        inherits: everyPropOf("radio-group", "Base UI Radio"),
      },
    ],
    keyboard: [
      { keys: "Tab", action: "Moves into the group, to the checked option." },
      { keys: "Arrow keys", action: "Move to the next or previous option and check it." },
      { keys: "Space", action: "Checks the focused option." },
    ],
    accessibility:
      "Name the group with a Fieldset's FieldsetLegend, and each option with an enclosing FieldLabel or Label.",
    motion: "Colours change over 150 ms; at once with reduced motion.",
  },
  {
    slug: "switch",
    title: "Switch",
    description: "An on/off control for settings that take effect at once.",
    category: "forms",
    registryName: "switch",
    imports: ["Label", "Switch"],
    usage:
      'export function AirplaneMode() {\n  return (\n    <Label>\n      <Switch name="airplane" /> Airplane mode\n    </Label>\n  );\n}',
    examples: ["switch-basic", "switch-description"],
    props: [
      {
        component: "Switch",
        rows: switchProps,
        inherits: everyPropOf("switch", "Base UI Switch"),
      },
    ],
    keyboard: [{ keys: "Space", action: "Turns it on or off." }],
    accessibility:
      "A switch changes a setting at once. For a choice saved with a form's submit button, use a Checkbox.",
    motion: "The thumb slides over 150 ms; with reduced motion it jumps.",
  },
  {
    slug: "slider",
    title: "Slider",
    description: "Pick a value or a range by dragging or with the arrow keys.",
    category: "forms",
    registryName: "slider",
    imports: ["Slider", "SliderLabel", "SliderValue"],
    usage:
      "export function Volume() {\n  return (\n    <Slider defaultValue={40}>\n      <SliderLabel>Volume</SliderLabel>\n      <SliderValue />\n    </Slider>\n  );\n}",
    examples: ["slider-basic", "slider-range"],
    props: [
      {
        component: "Slider",
        rows: { ...sliderOwnProps, ...sliderProps },
        inherits: everyPropOf("slider", "Base UI Slider"),
      },
    ],
    keyboard: [
      { keys: "Arrow keys", action: "Change the value by one step." },
      {
        keys: "Page Up, Page Down or Shift + Arrow keys",
        action: "Changes it by largeStep, 10 by default.",
      },
      { keys: "Home or End", action: "Jumps to the minimum or maximum." },
    ],
    accessibility:
      "Name it with SliderLabel. Without a visible label, aria-label or aria-labelledby on Slider names its one thumb, and aria-describedby describes it. A range needs a name for each thumb: pass thumbLabels, and SliderLabel, aria-label or aria-labelledby names the group. A right-to-left page needs DirectionProvider around it as well as dir: without it the pointer and the arrow keys run the wrong way. Getting started shows how.",
    motion: "The thumb's focus ring changes over 150 ms; at once with reduced motion.",
  },
  {
    slug: "select",
    title: "Select",
    description: "Pick one option, or several, from a list that opens from a button.",
    category: "forms",
    registryName: "select",
    imports: [
      "Select",
      "SelectContent",
      "SelectFieldLabel",
      "SelectItem",
      "SelectTrigger",
      "SelectValue",
    ],
    usage:
      'const fruits = [\n  { value: "apple", label: "Apple" },\n  { value: "pear", label: "Pear" },\n];\n\nexport function FruitSelect() {\n  return (\n    <Select items={fruits}>\n      <SelectFieldLabel>Fruit</SelectFieldLabel>\n      <SelectTrigger>\n        <SelectValue placeholder="Pick a fruit" />\n      </SelectTrigger>\n      <SelectContent>\n        {fruits.map((fruit) => (\n          <SelectItem key={fruit.value} value={fruit.value}>\n            {fruit.label}\n          </SelectItem>\n        ))}\n      </SelectContent>\n    </Select>\n  );\n}',
    examples: ["select-basic", "select-groups", "select-multiple", "select-objects"],
    notes: [
      {
        id: "marks",
        title: "A mark beside a label",
        text: "An icon can stand in the option before its label. For another mark, such as a circle with initials, wrap the mark and the label in a span with the classes `flex items-center gap-2`, and give the mark `shrink-0` to keep its width when the label wraps; Avatar and Badge have it already.",
      },
    ],
    props: [
      {
        component: "Select",
        rows: selectProps,
        inherits: everyPropOf("select", "Base UI Select"),
      },
      { component: "SelectTrigger", rows: selectTriggerProps },
      { component: "SelectContent", rows: selectContentProps },
      { component: "SelectValue", rows: selectValueProps },
    ],
    keyboard: [
      { keys: "Enter, Space or Arrow Down", action: "Opens the list when the trigger has focus." },
      { keys: "Arrow keys", action: "Move between options." },
      {
        keys: "Typing",
        action:
          "Jumps to the option that starts with the letters typed. While the list is closed, chooses it, unless multiple is set.",
      },
      { keys: "Enter or Space", action: "Chooses the option." },
      { keys: "Escape", action: "Closes the list." },
    ],
    accessibility:
      "Name it with SelectFieldLabel, or with aria-label on SelectTrigger. The trigger is read as a combobox with its value. SelectGroupLabel names a group of options and must sit inside a SelectGroup; shadcn/ui calls that part SelectLabel.",
    motion:
      "The list fades and scales in over 150 ms; with reduced motion it appears at once. With a mouse, the open list lines the chosen option up with the trigger; set alignItemWithTrigger={false} to open it below.",
  },
  {
    slug: "combobox",
    title: "Combobox",
    description: "A select you can type in to filter the options.",
    category: "forms",
    registryName: "combobox",
    imports: [
      "Combobox",
      "ComboboxContent",
      "ComboboxEmpty",
      "ComboboxInput",
      "ComboboxItem",
      "ComboboxList",
      "Field",
      "FieldLabel",
    ],
    clientUsage: true,
    usage:
      'const fruits = ["Apple", "Apricot", "Banana"];\n\nexport function FruitCombobox() {\n  return (\n    <Field>\n      <FieldLabel>Fruit</FieldLabel>\n      <Combobox items={fruits}>\n        <ComboboxInput placeholder="e.g. Apple" />\n        <ComboboxContent>\n          <ComboboxEmpty>No fruit found.</ComboboxEmpty>\n          <ComboboxList>\n            {(fruit: string) => (\n              <ComboboxItem key={fruit} value={fruit}>\n                {fruit}\n              </ComboboxItem>\n            )}\n          </ComboboxList>\n        </ComboboxContent>\n      </Combobox>\n    </Field>\n  );\n}',
    examples: ["combobox-basic", "combobox-field", "combobox-multiple", "combobox-objects"],
    notes: [
      {
        id: "several-values",
        title: "Several values",
        text: "With `multiple`, the user ticks as many options as they like, and a form submits them all under the one name. The field itself shows none of them once it is closed, so show the choices beside it. `showClear` adds a button that clears them all. The Multiple example lists them in the field's description and counts them in the placeholder.",
      },
      {
        id: "objects",
        title: "Objects as options",
        text: "Objects of the form `{ value, label }` work as they are: the label is shown and the value is submitted. For any other object, pass `itemToStringLabel`, `itemToStringValue` and `isItemEqualToValue`, or the field shows it as JSON. TypeScript doesn't take the type of the value from `items`, so name it: `<Combobox<Person> items={people}>`. The Objects example has all of it.",
      },
      {
        id: "marks",
        title: "A mark beside a label",
        text: "A mark of a set size that holds text or an icon, such as a circle with initials, needs the class `shrink-0` to keep its width beside a label that wraps; Avatar, Badge, Kbd and icons have it already.",
      },
      {
        id: "client-component",
        title: "Client component",
        text: 'ComboboxList takes a function, so the file that renders a Combobox must be a client component: in Next.js, start it with `"use client"`.',
      },
    ],
    props: [
      {
        component: "Combobox",
        rows: comboboxProps,
        inherits: everyPropOf("combobox", "Base UI Combobox"),
      },
      { component: "ComboboxContent", rows: comboboxContentProps },
      {
        component: "ComboboxInput",
        rows: comboboxInputProps,
        inherits: {
          text: "Every other prop goes to the input; className styles the frame. More on the input in",
          label: "Base UI Combobox",
          href: baseUi("combobox"),
        },
      },
    ],
    keyboard: [
      {
        keys: "Typing",
        action: "Filters the options. One whose whole name was typed comes first.",
      },
      { keys: "Arrow Down or Arrow Up", action: "Opens the list and moves between options." },
      {
        keys: "Enter",
        action:
          "Chooses the highlighted option: while typing, the first match. If nothing matches, the text is cleared and the form is submitted with an empty value, or with the earlier choice.",
      },
      {
        keys: "Tab",
        action: "Leaves the field. Text that wasn't chosen from the list is cleared.",
      },
      { keys: "Escape", action: "Closes the list. Pressed again, clears the choice." },
    ],
    accessibility:
      "Label the input with FieldLabel or a Label's htmlFor. Put a ComboboxEmpty in the list so people hear when nothing matches. ComboboxGroupLabel names a group of options and must sit inside a ComboboxGroup.",
    motion:
      "The list fades and scales in over 150 ms; with reduced motion it appears at once. It draws every option that matches, so pass limit={50} above a few hundred: on a processor slowed down four times, a list of 10,000 took over three seconds to open without it, and half a second with it.",
  },
  {
    slug: "toggle",
    title: "Toggle",
    description: "A button that stays pressed until it is pressed again.",
    category: "forms",
    registryName: "toggle",
    imports: ["Toggle"],
    usage:
      'export function BoldToggle() {\n  return <Toggle size="icon" aria-label="Bold">B</Toggle>;\n}',
    examples: ["toggle-basic", "toggle-outline"],
    props: [
      {
        component: "Toggle",
        rows: { ...toggleOwnProps, ...toggleProps },
        inherits: everyPropOf("toggle", "Base UI Toggle"),
      },
    ],
    notes: [
      pressedColourNote,
      {
        id: "own-toggle",
        title: "A toggle of your own",
        text: "`toggleVariants` gives the classes of a Toggle to one you build yourself. It takes `variant` and `size`, and the element looks pressed while it has `data-pressed`, which Base UI's Toggle sets. Its class `glowyx` is what lets `styles.css` style yours, so keep it. Call it in a client component: its file is one.",
      },
    ],
    keyboard: [{ keys: "Enter or Space", action: "Presses or releases it." }],
    accessibility:
      "Give an icon-only toggle an aria-label. To put several together, use Toggle Group. A toggle is not a form field: use Switch or Checkbox for values a form submits.",
    motion: "Colours change over 150 ms; at once with reduced motion.",
  },
  {
    slug: "toggle-group",
    title: "Toggle Group",
    description: "A row of toggles where one or several can be pressed.",
    category: "forms",
    registryName: "toggle-group",
    imports: ["Toggle", "ToggleGroup"],
    usage:
      'export function Alignment() {\n  return (\n    <ToggleGroup aria-label="Text alignment" defaultValue={["left"]}>\n      <Toggle value="left">Left</Toggle>\n      <Toggle value="right">Right</Toggle>\n    </ToggleGroup>\n  );\n}',
    examples: ["toggle-group-basic", "toggle-group-multiple"],
    props: [
      {
        component: "ToggleGroup",
        rows: { ...toggleOwnProps, ...toggleGroupProps },
        inherits: everyPropOf("toggle-group", "Base UI Toggle Group"),
      },
    ],
    notes: [
      {
        id: "layout",
        title: "Size and layout",
        text: "Toggles that don't fit side by side go on to the next line. In a flex row the group doesn't shrink to make room for what is beside it: give a row that has to fit a phone `flex-wrap`. A vertical group is one column, as wide as its widest toggle.",
      },
      pressedColourNote,
      {
        id: "toggle",
        title: "The Toggle that goes with it",
        text: "The group is made for our Toggle, which takes its `variant` and `size` from it. The first shadcn command under Installation copies the group alone, and the second adds Toggle. If you keep a `toggle.tsx` of your own, one built on Base UI's Toggle still works in the group, but set its `variant` and `size` on each toggle. One built on another library, such as Radix, doesn't take part in the group.",
      },
    ],
    keyboard: [
      { keys: "Arrow keys", action: "Move between toggles, and from the last to the first." },
      { keys: "Home or End", action: "Moves to the first or last toggle." },
      { keys: "Enter or Space", action: "Presses or releases the focused toggle." },
    ],
    accessibility:
      "Give an icon-only toggle an aria-label, and the group one too. A toggle is not a form field: use Switch or Checkbox for values a form submits.",
    motion: "Colours change over 150 ms; at once with reduced motion.",
  },
  {
    slug: "number-field",
    title: "Number Field",
    description: "A number input with minus and plus buttons, limits and formatting.",
    category: "forms",
    registryName: "number-field",
    imports: ["Field", "FieldLabel", "NumberField"],
    usage:
      'export function GuestsField() {\n  return (\n    <Field>\n      <FieldLabel>Guests</FieldLabel>\n      <NumberField name="guests" defaultValue={2} min={1} max={10} />\n    </Field>\n  );\n}',
    examples: ["number-field-basic", "number-field-currency"],
    props: [
      {
        component: "NumberField",
        rows: { ...numberFieldOwnProps, ...numberFieldProps },
        inherits: {
          text: "aria-label, aria-labelledby, aria-describedby, aria-invalid, aria-required, aria-errormessage, placeholder, autoFocus, autoComplete, inputMode, enterKeyHint, maxLength and tabIndex go to the input; every other prop goes to the root. More in",
          label: "Base UI Number Field",
          href: baseUi("number-field"),
        },
      },
    ],
    keyboard: [
      { keys: "Arrow Up or Arrow Down", action: "Adds or subtracts one step." },
      {
        keys: "Shift + Arrow Up or Arrow Down",
        action: "Adds or subtracts largeStep, 10 by default.",
      },
      {
        keys: "Alt + Arrow Up or Arrow Down",
        action: "Adds or subtracts smallStep, 0.1 by default.",
      },
      { keys: "Home or End", action: "The minimum or maximum, when set." },
    ],
    accessibility:
      "Label it with FieldLabel, or with a Label whose htmlFor matches the id you pass. Don't put a Label around it: the input's name would hold the names of its buttons too. Tab skips the minus and plus buttons; the arrow keys do the same job. Pass locale when the page renders on the server, so the server and the browser format the number the same way.",
    motion:
      "The frame's ring and the buttons' colours change over 150 ms; at once with reduced motion.",
  },
  {
    slug: "avatar",
    title: "Avatar",
    description:
      "A person's picture, with their initials when there is no picture, alone or in a group.",
    category: "data-display",
    registryName: "avatar",
    imports: ["Avatar", "AvatarFallback", "AvatarImage"],
    usage:
      "export function UserAvatar({ user }: { user: { name: string; initials: string; picture?: string } }) {\n  return (\n    <Avatar>\n      <AvatarImage src={user.picture} alt={user.name} />\n      <AvatarFallback>{user.initials}</AvatarFallback>\n    </Avatar>\n  );\n}",
    examples: ["avatar-basic", "avatar-group"],
    props: [
      { component: "Avatar", rows: avatarProps, inherits: everyPropOf("avatar", "Base UI Avatar") },
      { component: "AvatarImage", rows: avatarImageProps },
      { component: "AvatarFallback", rows: avatarFallbackProps },
      {
        component: "AvatarGroup",
        rows: avatarGroupProps,
        inherits: {
          ...renderNote("div"),
          text: 'Put words such as "+5 others" after the group, not in it. Also takes any div attribute. More on render in',
        },
      },
    ],
    accessibility:
      "Give AvatarImage an alt with the person's name. Until the picture loads, or if it fails, the fallback's initials show instead. When the name is written next to the avatar, pass alt=\"\" and aria-hidden on Avatar so the name isn't read twice.",
  },
  {
    slug: "badge",
    title: "Badge",
    description: "A short label for a status, a count or a category. It stays on one line.",
    category: "data-display",
    registryName: "badge",
    imports: ["Badge"],
    usage: 'export function PaidBadge() {\n  return <Badge variant="success">Paid</Badge>;\n}',
    examples: ["badge-variants"],
    props: [{ component: "Badge", rows: badgeProps, inherits: renderNote("span") }],
    accessibility:
      "A badge is plain text. Its colour adds meaning but can't carry it alone, so say the status in its words.",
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
    examples: ["card-basic", "card-team"],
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
    slug: "table",
    title: "Table",
    description: "A semantic table with a caption, header, body, footer and sortable columns.",
    category: "data-display",
    registryName: "table",
    imports: [
      "Table",
      "TableBody",
      "TableCaption",
      "TableCell",
      "TableHead",
      "TableHeader",
      "TableRow",
    ],
    usage:
      'export function Orders() {\n  return (\n    <Table>\n      <TableCaption>Recent orders</TableCaption>\n      <TableHeader>\n        <TableRow>\n          <TableHead>Order</TableHead>\n          <TableHead>Customer</TableHead>\n        </TableRow>\n      </TableHeader>\n      <TableBody>\n        <TableRow>\n          <TableHead scope="row">#1042</TableHead>\n          <TableCell>Ana Silva</TableCell>\n        </TableRow>\n      </TableBody>\n    </Table>\n  );\n}',
    examples: ["table-basic", "table-sortable", "table-selectable"],
    props: [
      { component: "Table", rows: tableProps, inherits: partsNote },
      { component: "TableRow", rows: tableRowProps },
      { component: "TableHead", rows: tableHeadProps },
      { component: "TableSortButton", rows: tableSortButtonProps, inherits: renderNote("button") },
    ],
    keyboard: [
      { keys: "Enter or Space", action: "On a sort button, sorts its column." },
      {
        keys: "Arrow keys",
        action: "Scroll a table that is wider than its container, once the table has focus.",
      },
    ],
    accessibility:
      'Name the table with TableCaption, and use TableHead for header cells. The cell that names a row, such as an order number, is a TableHead with scope="row": a screen reader then says whose value each cell holds. In a sortable column, sort on TableHead sets aria-sort, and TableSortButton is the button that changes it; its arrow is hidden from screen readers. In a table with rows to select, name each checkbox after its row: the checkbox tells a screen reader what is selected. aria-selected colours a row too, but is for a grid and says little in a plain table. A table wider than its container scrolls sideways, and joins the Tab order so keyboard users can scroll it. A screen reader then reads its container as a group with the table\'s name.',
    motion: "Colours change over 150 ms; at once with reduced motion.",
  },
  {
    slug: "kbd",
    title: "Kbd",
    description: "A key or a shortcut, drawn as a small key.",
    category: "data-display",
    registryName: "kbd",
    imports: ["Kbd"],
    usage: "export function CtrlKey() {\n  return <Kbd>Ctrl</Kbd>;\n}",
    examples: ["kbd-basic"],
    props: [{ component: "Kbd", rows: kbdProps, inherits: renderNote("kbd") }],
    notes: [
      {
        id: "right-to-left",
        title: "In a right-to-left page",
        text: "The keys of a shortcut such as ⌘1 keep their order. Put text beside an icon, or in a fragment, in a span of its own: Firefox turns it round otherwise.",
      },
    ],
    accessibility:
      "Kbd renders a kbd element. Write keys as people say them, such as Ctrl or Shift; screen readers read symbols such as ⌘ unpredictably.",
  },
  {
    slug: "separator",
    title: "Separator",
    description: "A thin line between sections, across or down.",
    category: "data-display",
    registryName: "separator",
    imports: ["Separator"],
    usage: "export function Divider() {\n  return <Separator />;\n}",
    examples: ["separator-basic"],
    props: [
      {
        component: "Separator",
        rows: separatorProps,
        inherits: everyPropOf("separator", "Base UI Separator"),
      },
    ],
    accessibility:
      "It has role separator and its orientation. When it only decorates, aria-hidden takes it out of what screen readers read.",
  },
  {
    slug: "skeleton",
    title: "Skeleton",
    description: "A placeholder in the shape of content that is still loading.",
    category: "data-display",
    registryName: "skeleton",
    imports: ["Skeleton"],
    usage: 'export function LoadingName() {\n  return <Skeleton className="h-4 w-32" />;\n}',
    examples: ["skeleton-basic"],
    props: [{ component: "Skeleton", rows: skeletonProps, inherits: renderNote("div") }],
    accessibility:
      "Skeletons are hidden from screen readers. Mark the region that is loading with aria-busy, and say in text what is loading if it takes long.",
    motion: "It pulses; with reduced motion it holds still.",
  },
  {
    slug: "progress",
    title: "Progress",
    description: "A bar that shows how far a task has got, or that it is under way.",
    category: "data-display",
    registryName: "progress",
    imports: ["Progress", "ProgressLabel", "ProgressValue"],
    usage:
      "export function Upload() {\n  return (\n    <Progress value={60}>\n      <ProgressLabel>Uploading report</ProgressLabel>\n      <ProgressValue />\n    </Progress>\n  );\n}",
    examples: ["progress-basic", "progress-indeterminate"],
    props: [
      {
        component: "Progress",
        rows: progressProps,
        inherits: everyPropOf("progress", "Base UI Progress"),
      },
      {
        component: "ProgressValue",
        rows: progressValueProps,
        inherits: everyPropOf("progress", "Base UI Progress"),
      },
    ],
    accessibility:
      'Name every bar with a ProgressLabel, or with aria-label on Progress. Screen readers read the value as a percentage, unless you pass format, and a bar with no value as "indeterminate progress".',
    motion:
      "The bar moves to a new value over 150 ms. A bar with no value slides across the track, again and again, from the start of the line to its end; with reduced motion it holds still, as pale stripes across the whole track. It prints as stripes too.",
  },
  {
    slug: "spinner",
    title: "Spinner",
    description: "A spinning mark that says something is loading.",
    category: "data-display",
    registryName: "spinner",
    imports: ["Spinner"],
    usage: "export function Loading() {\n  return <Spinner />;\n}",
    examples: ["spinner-basic"],
    props: [{ component: "Spinner", rows: spinnerProps, inherits: renderNote("span") }],
    accessibility:
      'It has role status and holds the hidden text "Loading", which screen readers read (set label to change it). Next to text that already says so, pass aria-hidden.',
    motion: "It spins; with reduced motion it holds still.",
  },
  {
    slug: "alert",
    title: "Alert",
    description: "A message that stands out from the page, with an optional status.",
    category: "overlays",
    registryName: "alert",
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
    accessibility:
      'An error or a warning has role alert: a screen reader reads it as soon as it appears, over what it was saying. The others have role status, which waits for a pause. Pass another role to change that, such as role="alert" for a calm message that must be heard at once. A message that is part of the page from the start needs neither: pass role="none", so it isn\'t announced when the page opens. The icon is decorative, so say what happened in AlertTitle.',
  },
  {
    slug: "toast",
    title: "Toast",
    description:
      "Short messages at the edge of the screen that go away on their own, or wait for an answer.",
    category: "overlays",
    registryName: "toast",
    imports: ["Button", "Toaster", "toast"],
    clientUsage: true,
    usage:
      '// toast() also has info, warning, error, promise and dismiss.\nexport function SaveButton() {\n  return (\n    <Button onClick={() => toast.success("Changes saved")}>\n      Save changes\n    </Button>\n  );\n}\n\nexport function App() {\n  return (\n    <>\n      <SaveButton />\n      {/* Once, in your root layout, after the page. Without it no toast appears. */}\n      <Toaster />\n    </>\n  );\n}',
    notes: [
      {
        id: "closing-and-updating",
        title: "Closing and updating a toast",
        text: "`toast()` and its variants return the toast's id. `toast.dismiss(id)` closes that one, `toast.dismiss()` closes them all, and a new toast with the same `id` replaces it in place. `toast.promise` shows `loading`, then puts the outcome in its place: `success` and `error` are what to show, or functions that make it from the result or the reason. It returns the promise you gave it.",
        code: 'const id = toast("Connection lost", { timeout: 0 });\n// Later: say so in the same toast, or close it.\ntoast.success("Connected again", { id });\ntoast.dismiss(id);\n\ntoast.promise(uploadFile(), {\n  loading: "Uploading…",\n  success: (file) => file.name + " is uploaded",\n  error: "Upload failed",\n});',
      },
    ],
    examples: ["toast-basic", "toast-status", "toast-action", "toast-promise"],
    props: [
      {
        component: "Toaster",
        rows: toasterProps,
        inherits: {
          text: "Toaster passes its ref and any other prop to the viewport. Except for children, it takes the props of",
          label: "Base UI Toast's Viewport",
          href: baseUi("toast"),
        },
      },
      { component: "toast()", rows: toastOptionsProps },
    ],
    keyboard: [
      { keys: "F6", action: "Moves focus to the toasts, which all show the focus ring, and back." },
      { keys: "Tab", action: "Moves to each toast and its buttons, newest first." },
      { keys: "Arrow keys", action: "Scroll a long message, once Tab has moved to it." },
      {
        keys: "Escape",
        action: "Closes the toast that has focus, and leaves a dialog or popover behind it open.",
      },
    ],
    accessibility:
      'Toasts sit in a landmark named by label ("Notifications") and are read politely. toast.error and priority "high" are read at once. A toast waits while the pointer or focus is on it, and one with an action stays until it is used or closed. A message taller than half the screen scrolls inside its toast, so that its buttons stay in view, and a stack taller than the screen scrolls too. A toast is easily missed or closed, so don\'t make it the only way to do something.',
    motion:
      "Toasts fade and slide in from their edge over 150 ms, and can be swiped away toward it. With reduced motion they appear and go at once.",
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
    examples: ["dialog-basic", "dialog-several-triggers"],
    notes: [
      {
        id: "payload",
        title: "One dialog, several triggers",
        text: "Give each DialogTrigger a `payload`, and pass Dialog a function as its children: it receives the payload of the trigger that opened it. The Several triggers example below shows it. `Dialog<Member>` gives that payload its type. In Next.js, do this in a client component: a server component cannot pass a function. Alert Dialog and Drawer work the same way.",
      },
      {
        id: "payload-values",
        title: "What to pass as a payload",
        text: "A payload has to be the same on every render, so pass an item of your data, a string or an id. An object written inside the function is new each time, and React stops with an error. If you set `open` yourself, the dialog still has the payload of the last trigger pressed. For a dialog that starts empty, such as New member, use a DialogTrigger without a payload.",
      },
      descriptionNote("DialogDescription"),
    ],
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
      "Fades and scales in over 150 ms. With reduced motion on, it appears and disappears at once.",
  },
  {
    slug: "alert-dialog",
    title: "Alert Dialog",
    description: "Asks the user to confirm before an action happens.",
    category: "overlays",
    registryName: "alert-dialog",
    imports: [
      "AlertDialog",
      "AlertDialogClose",
      "AlertDialogContent",
      "AlertDialogDescription",
      "AlertDialogFooter",
      "AlertDialogHeader",
      "AlertDialogTitle",
      "AlertDialogTrigger",
      "Button",
    ],
    usage:
      'export function DeleteProject() {\n  return (\n    <AlertDialog>\n      <AlertDialogTrigger render={<Button variant="outline" />}>\n        Delete project\n      </AlertDialogTrigger>\n      <AlertDialogContent>\n        <AlertDialogHeader>\n          <AlertDialogTitle>Delete this project?</AlertDialogTitle>\n          <AlertDialogDescription>\n            Its files and settings are removed for good. This can\'t be undone.\n          </AlertDialogDescription>\n        </AlertDialogHeader>\n        <AlertDialogFooter>\n          <AlertDialogClose render={<Button variant="outline" />}>Cancel</AlertDialogClose>\n          <AlertDialogClose render={<Button variant="destructive" />}>Delete</AlertDialogClose>\n        </AlertDialogFooter>\n      </AlertDialogContent>\n    </AlertDialog>\n  );\n}',
    examples: ["alert-dialog-basic"],
    notes: [descriptionNote("AlertDialogDescription")],
    props: [
      {
        component: "AlertDialog",
        rows: alertDialogProps,
        inherits: {
          text: "For the other props of Alert Dialog and its parts, see",
          label: "Base UI Alert Dialog",
          href: baseUi("alert-dialog"),
        },
      },
      { component: "AlertDialogContent", rows: alertDialogContentProps },
    ],
    keyboard: [
      { keys: "Enter or Space", action: "On the trigger, opens the dialog." },
      { keys: "Tab", action: "Moves between the dialog's buttons. Focus stays inside." },
      { keys: "Escape", action: "Closes it, as Cancel does." },
    ],
    accessibility:
      "Read as an alert dialog, named by AlertDialogTitle and described by AlertDialogDescription. It doesn't close when the user clicks outside, so they have to choose. Focus starts on the first button, so put the safe choice first.",
    motion:
      "Fades and scales in over 150 ms. With reduced motion on, it appears and disappears at once.",
  },
  {
    slug: "drawer",
    title: "Drawer",
    description: "A panel that slides in from an edge of the screen and can be swiped away.",
    category: "overlays",
    registryName: "drawer",
    imports: [
      "Button",
      "Drawer",
      "DrawerClose",
      "DrawerContent",
      "DrawerDescription",
      "DrawerFooter",
      "DrawerHeader",
      "DrawerTitle",
      "DrawerTrigger",
    ],
    usage:
      'export function FilterDrawer() {\n  return (\n    <Drawer>\n      <DrawerTrigger render={<Button variant="outline" />}>Filters</DrawerTrigger>\n      <DrawerContent>\n        <DrawerHeader>\n          <DrawerTitle>Filters</DrawerTitle>\n          <DrawerDescription>Narrow the list of results.</DrawerDescription>\n        </DrawerHeader>\n        <DrawerFooter>\n          <DrawerClose render={<Button />}>Apply filters</DrawerClose>\n        </DrawerFooter>\n      </DrawerContent>\n    </Drawer>\n  );\n}',
    examples: ["drawer-basic", "drawer-sides"],
    notes: [descriptionNote("DrawerDescription")],
    props: [
      {
        component: "Drawer",
        rows: drawerProps,
        inherits: {
          text: "side takes the place of Base UI's swipeDirection, and there are no snap points. For the other props of Drawer and its parts, see",
          label: "Base UI Drawer",
          href: baseUi("drawer"),
        },
      },
      { component: "DrawerContent", rows: drawerContentProps },
    ],
    keyboard: [
      { keys: "Enter or Space", action: "On the trigger, opens the drawer." },
      { keys: "Tab", action: "Moves between controls. Focus stays inside." },
      { keys: "Escape", action: "Closes the drawer." },
    ],
    accessibility:
      "Read as a dialog named by DrawerTitle. Focus moves in when it opens and back to the trigger when it closes. Swiping is extra: the close button and Escape always work.",
    motion:
      "Slides in from its edge over 150 ms. With reduced motion it appears at once. A swipe moves it with the finger, and the backdrop fades as it goes.",
  },
  {
    slug: "popover",
    title: "Popover",
    description: "Extra content or controls in a panel that opens from a button.",
    category: "overlays",
    registryName: "popover",
    imports: [
      "Button",
      "Popover",
      "PopoverClose",
      "PopoverContent",
      "PopoverDescription",
      "PopoverTitle",
      "PopoverTrigger",
    ],
    usage:
      'export function InvitePopover() {\n  return (\n    <Popover>\n      <PopoverTrigger render={<Button variant="outline" />}>Invite</PopoverTrigger>\n      <PopoverContent>\n        <PopoverTitle>Invite people</PopoverTitle>\n        <PopoverDescription>They get an email with a link to this project.</PopoverDescription>\n        <PopoverClose render={<Button />}>Send invite</PopoverClose>\n      </PopoverContent>\n    </Popover>\n  );\n}',
    examples: ["popover-basic"],
    props: [
      {
        component: "Popover",
        rows: popoverProps,
        inherits: {
          text: "For the other props of Popover and its parts, see",
          label: "Base UI Popover",
          href: baseUi("popover"),
        },
      },
      { component: "PopoverTrigger", rows: popoverTriggerProps },
      { component: "PopoverContent", rows: popoverContentProps },
    ],
    keyboard: [
      {
        keys: "Enter or Space",
        action: "On the trigger, opens the popover and moves focus into it.",
      },
      { keys: "Escape", action: "Closes it and returns focus to the trigger." },
    ],
    accessibility:
      "Read as a dialog named by PopoverTitle. With openOnHover it also opens on hover. Keyboard and touch users open it by pressing the trigger. PopoverDescription is a paragraph: to put a list or several paragraphs in it, pass render={<div />}. Focus moves to the first control, so a popover with a long text above its only button opens scrolled to the end. To open it at the beginning, give PopoverTitle a ref and tabIndex={-1}, and pass the ref to PopoverContent as initialFocus.",
    motion: "The popover fades and scales in over 150 ms; with reduced motion it appears at once.",
  },
  {
    slug: "tooltip",
    title: "Tooltip",
    description: "A short visual label that appears when a control is hovered or focused.",
    category: "overlays",
    registryName: "tooltip",
    imports: ["Button", "Tooltip", "TooltipContent", "TooltipTrigger"],
    usageImports: [{ from: "lucide-react", names: ["Plus"] }],
    usage:
      'export function AddItem() {\n  return (\n    <Tooltip>\n      <TooltipTrigger render={<Button size="icon" variant="outline" aria-label="Add item" />}>\n        <Plus aria-hidden="true" />\n      </TooltipTrigger>\n      <TooltipContent>Add item</TooltipContent>\n    </Tooltip>\n  );\n}',
    examples: ["tooltip-basic", "tooltip-disabled", "tooltip-toolbar"],
    props: [
      { component: "TooltipProvider", rows: tooltipProviderProps },
      {
        component: "Tooltip",
        rows: tooltipProps,
        inherits: {
          text: "For the other props of Tooltip and its parts, see",
          label: "Base UI Tooltip",
          href: baseUi("tooltip"),
        },
      },
      { component: "TooltipTrigger", rows: tooltipTriggerProps },
      { component: "TooltipContent", rows: tooltipContentProps },
    ],
    keyboard: [
      { keys: "Tab", action: "To the trigger, shows the tooltip." },
      { keys: "Escape", action: "Hides it." },
    ],
    accessibility:
      "A tooltip is a visual label only: screen readers don't read it, and touch screens never show it. Give an icon-only trigger an aria-label with the same words. Keep a tooltip to a few words, and never put the only copy of something in one. A disabled Button can't be reached with the keyboard, and its tooltip mostly doesn't show on hover either. With focusableWhenDisabled it stays in the tab order, and its tooltip shows on hover and on keyboard focus. Put the reason in visible text as well, and point the button's aria-describedby at it.",
    motion: "The tooltip fades and scales in over 150 ms; with reduced motion it appears at once.",
  },
  {
    slug: "preview-card",
    title: "Preview Card",
    description: "A preview of a link's destination that appears on hover.",
    category: "overlays",
    registryName: "preview-card",
    imports: ["PreviewCard", "PreviewCardContent", "PreviewCardTrigger"],
    usage:
      'export function BuiltOn() {\n  return (\n    <p>\n      Glowyx UI is built on{" "}\n      <PreviewCard>\n        <PreviewCardTrigger href="https://base-ui.com">Base UI</PreviewCardTrigger>\n        <PreviewCardContent>\n          <p className="font-medium text-sm">Base UI</p>\n          <p className="text-muted-foreground text-sm">\n            Unstyled, accessible components for building React apps.\n          </p>\n        </PreviewCardContent>\n      </PreviewCard>\n      .\n    </p>\n  );\n}',
    examples: ["preview-card-basic"],
    props: [
      {
        component: "PreviewCard",
        rows: previewCardProps,
        inherits: {
          text: "For the other props of PreviewCard and its parts, see",
          label: "Base UI Preview Card",
          href: baseUi("preview-card"),
        },
      },
      { component: "PreviewCardTrigger", rows: previewCardTriggerProps },
      { component: "PreviewCardContent", rows: previewCardContentProps },
    ],
    keyboard: [
      { keys: "Tab", action: "To the link, shows the preview. Focus stays on the link." },
      { keys: "Enter", action: "Follows the link." },
    ],
    accessibility:
      "The preview is for sighted mouse and keyboard users. Screen readers and touch screens get only the link, so put nothing in the card that the linked page doesn't also have.",
    motion:
      "The preview card fades and scales in over 150 ms; with reduced motion it appears at once.",
  },
  {
    slug: "menu",
    title: "Menu",
    description: "A list of actions that opens from a button.",
    category: "overlays",
    registryName: "menu",
    imports: [
      "Button",
      "Menu",
      "MenuContent",
      "MenuItem",
      "MenuSeparator",
      "MenuShortcut",
      "MenuTrigger",
    ],
    usage:
      'export function OptionsMenu() {\n  return (\n    <Menu>\n      <MenuTrigger render={<Button variant="outline" />}>Options</MenuTrigger>\n      <MenuContent>\n        <MenuItem>\n          Edit <MenuShortcut>⌘E</MenuShortcut>\n        </MenuItem>\n        <MenuItem>\n          Duplicate <MenuShortcut>⌘D</MenuShortcut>\n        </MenuItem>\n        <MenuSeparator />\n        <MenuItem>Archive</MenuItem>\n        <MenuItem variant="destructive">Delete</MenuItem>\n      </MenuContent>\n    </Menu>\n  );\n}',
    examples: ["menu-basic", "menu-checkbox-radio", "menu-submenu", "menu-alert-dialog"],
    notes: [
      {
        id: "groups",
        title: "Groups and submenus",
        text: "A MenuGroupLabel must sit inside a MenuGroup or a MenuRadioGroup: anywhere else the menu throws an error when it opens. In a right-to-left page inside DirectionProvider, submenus open to the left.",
      },
      {
        id: "marks",
        title: "A mark beside a label",
        text: "A mark of a set size that holds text or an icon, such as a circle with initials, needs the class `shrink-0` to keep its width beside a label that wraps; Avatar, Badge, Kbd and icons have it already.",
      },
      {
        id: "dialogs",
        title: "Asking before an item acts",
        text: "To confirm an action such as Delete, let the item's `onClick` open an Alert Dialog whose open state you hold, as the last example does. The item stays a menu item for screen readers, and closing the dialog puts the focus back on the menu's button. An AlertDialogTrigger that renders a MenuItem looks the same, but is read as a button inside the menu.",
      },
    ],
    props: [
      {
        component: "Menu",
        rows: menuProps,
        inherits: {
          text: "For the other props of Menu and its parts, see",
          label: "Base UI Menu",
          href: baseUi("menu"),
        },
      },
      { component: "MenuTrigger", rows: menuTriggerProps },
      { component: "MenuContent", rows: menuContentProps },
      { component: "MenuItem", rows: menuItemProps },
      { component: "MenuLinkItem", rows: menuLinkItemProps },
      { component: "MenuCheckboxItem", rows: menuCheckboxItemProps },
      { component: "MenuRadioGroup", rows: menuRadioGroupProps },
    ],
    keyboard: [
      { keys: "Enter, Space or Arrow Down", action: "On the trigger, opens the menu." },
      { keys: "Arrow Up and Arrow Down", action: "Move between items." },
      { keys: "Arrow Right and Arrow Left", action: "Open and close a submenu." },
      { keys: "Typing", action: "Jumps to the item that starts with the letters typed." },
      { keys: "Enter or Space", action: "Chooses the item." },
      { keys: "Escape", action: "Closes the menu." },
    ],
    accessibility:
      "Read as a menu of menu items. Checkbox and radio items say whether they're checked. Name the trigger with its text or an aria-label. Use MenuLinkItem for an item that goes to another page.",
    motion: "The menu fades and scales in over 150 ms; with reduced motion it appears at once.",
  },
  {
    slug: "context-menu",
    title: "Context Menu",
    description: "A menu of actions that opens at the pointer on right-click or long press.",
    category: "overlays",
    registryName: "context-menu",
    imports: [
      "ContextMenu",
      "ContextMenuContent",
      "ContextMenuTrigger",
      "MenuItem",
      "MenuSeparator",
    ],
    usage:
      'export function FileCard() {\n  return (\n    <ContextMenu>\n      <ContextMenuTrigger className="rounded-lg border p-6">Q3 report.pdf</ContextMenuTrigger>\n      <ContextMenuContent>\n        <MenuItem>Open</MenuItem>\n        <MenuItem>Rename</MenuItem>\n        <MenuSeparator />\n        <MenuItem variant="destructive">Delete</MenuItem>\n      </ContextMenuContent>\n    </ContextMenu>\n  );\n}',
    examples: ["context-menu-basic"],
    props: [
      {
        component: "ContextMenu",
        rows: contextMenuProps,
        inherits: {
          text: "For the other props of Context Menu and its parts, see",
          label: "Base UI Context Menu",
          href: baseUi("context-menu"),
        },
      },
      {
        component: "ContextMenuContent",
        rows: contextMenuContentProps,
        inherits: {
          text: "Its items are Menu's parts (MenuItem, MenuCheckboxItem, MenuSub…), and a MenuGroupLabel must sit inside a MenuGroup here too. Their props are on",
          label: "the Menu page",
          href: "../menu/",
        },
      },
    ],
    keyboard: [
      { keys: "Arrow Up and Arrow Down", action: "Move between items." },
      { keys: "Enter or Space", action: "Chooses the item." },
      { keys: "Escape", action: "Closes the menu." },
    ],
    accessibility:
      "A context menu is an extra path. Keyboard and touch users may never find it, so put each of its actions somewhere visible too, such as a Menu on a button.",
    motion: "The menu fades and scales in over 150 ms; with reduced motion it appears at once.",
  },
  {
    slug: "tabs",
    title: "Tabs",
    description: "Panels of content shown one at a time, chosen from a row of tabs.",
    category: "navigation",
    registryName: "tabs",
    imports: ["Tabs", "TabsContent", "TabsList", "TabsTrigger"],
    usage:
      'export function AccountTabs() {\n  return (\n    <Tabs defaultValue="profile">\n      <TabsList aria-label="Account">\n        <TabsTrigger value="profile">Profile</TabsTrigger>\n        <TabsTrigger value="password">Password</TabsTrigger>\n      </TabsList>\n      <TabsContent value="profile">Your name and photo.</TabsContent>\n      <TabsContent value="password">Change your password.</TabsContent>\n    </Tabs>\n  );\n}',
    examples: ["tabs-basic", "tabs-vertical"],
    props: [
      {
        component: "Tabs",
        rows: tabsProps,
        inherits: everyPropOf("tabs", "Base UI Tabs"),
      },
      { component: "TabsList", rows: tabsListProps },
      { component: "TabsTrigger", rows: tabsTriggerProps },
      { component: "TabsContent", rows: tabsContentProps },
    ],
    keyboard: [
      { keys: "Arrow keys", action: "Move to the previous or next tab and show its panel." },
      { keys: "Home or End", action: "Moves to the first or last tab and shows its panel." },
    ],
    accessibility:
      'Name the list with aria-label, or with aria-labelledby pointing at a heading. Only the selected tab is in the Tab order. The arrow keys move between tabs and show each panel as they reach it; pass activateOnFocus={false} when a panel is slow to show, so Enter or Space chooses it. A list too wide for its container scrolls sideways, and the focused tab scrolls into view. A vertical list scrolls inside Tabs when Tabs has a height; if it only has a max-height, pass className="self-stretch" to TabsList. In a right-to-left page, wrap your app in DirectionProvider with direction="rtl" as well as setting dir="rtl": the arrow keys follow the provider, not dir.',
    motion: "Colours change over 150 ms; at once with reduced motion.",
  },
  {
    slug: "accordion",
    title: "Accordion",
    description: "A stack of sections that each open to show more.",
    category: "navigation",
    registryName: "accordion",
    imports: ["Accordion", "AccordionContent", "AccordionItem", "AccordionTrigger"],
    usage:
      'export function Faq() {\n  return (\n    <Accordion>\n      <AccordionItem value="free">\n        <AccordionTrigger>Is there a free plan?</AccordionTrigger>\n        <AccordionContent>The free plan covers one project.</AccordionContent>\n      </AccordionItem>\n      <AccordionItem value="cancel">\n        <AccordionTrigger>Can I cancel at any time?</AccordionTrigger>\n        <AccordionContent>You keep access until the end of the billing period.</AccordionContent>\n      </AccordionItem>\n    </Accordion>\n  );\n}',
    examples: ["accordion-basic", "accordion-multiple"],
    props: [
      {
        component: "Accordion",
        rows: accordionProps,
        inherits: everyPropOf("accordion", "Base UI Accordion"),
      },
      { component: "AccordionItem", rows: accordionItemProps },
      { component: "AccordionTrigger", rows: accordionTriggerProps },
      { component: "AccordionContent", rows: accordionContentProps },
    ],
    keyboard: [
      { keys: "Enter or Space", action: "Opens or closes the focused section." },
      { keys: "Tab", action: "Moves to the next trigger, or into an open section." },
    ],
    accessibility:
      "Each trigger is a button inside a heading, level 3 unless you set headingLevel to fit your page. An open panel is a region named by its trigger. Closed panels stay in the page, hidden until found, so the browser's find in page and search engines reach their text; pass hiddenUntilFound={false} to leave them out. Form fields in a closed section are still sent with their form. If the first invalid field is in one, the section opens and the field takes the focus. Leave at least 8px free at each side of the accordion, also in a box that scrolls: a trigger's focus ring reaches that far past its text.",
    motion:
      "A section opens and closes over 150 ms, and its arrow turns; with reduced motion both happen at once.",
  },
  {
    slug: "collapsible",
    title: "Collapsible",
    description: "One section that opens and closes from a trigger.",
    category: "navigation",
    registryName: "collapsible",
    imports: ["Button", "Collapsible", "CollapsibleContent", "CollapsibleTrigger"],
    usage:
      'export function OrderItems() {\n  return (\n    <Collapsible>\n      <CollapsibleTrigger render={<Button variant="ghost" size="sm" />}>Show items</CollapsibleTrigger>\n      <CollapsibleContent>Notebook, pen set and desk lamp.</CollapsibleContent>\n    </Collapsible>\n  );\n}',
    examples: ["collapsible-basic"],
    props: [
      {
        component: "Collapsible",
        rows: collapsibleProps,
        inherits: everyPropOf("collapsible", "Base UI Collapsible"),
      },
      { component: "CollapsibleContent", rows: collapsibleContentProps },
    ],
    keyboard: [{ keys: "Enter or Space", action: "Opens or closes the content." }],
    accessibility:
      "The trigger is a button that tells screen readers whether the content is open. Name it after what it shows; its name needn't change when it opens. Closed content leaves the page, and its form fields leave the form with it. With keepMounted or hiddenUntilFound they are still sent with it. If the first invalid field is among them, the content opens and the field takes the focus.",
    motion:
      "The content opens and closes over 150 ms; with reduced motion it appears and goes at once.",
  },
  {
    slug: "breadcrumbs",
    title: "Breadcrumbs",
    description: "The trail of pages that leads to the current one.",
    category: "navigation",
    registryName: "breadcrumbs",
    imports: [
      "Breadcrumbs",
      "BreadcrumbsItem",
      "BreadcrumbsLink",
      "BreadcrumbsList",
      "BreadcrumbsPage",
      "BreadcrumbsSeparator",
    ],
    usage:
      'export function Trail() {\n  return (\n    <Breadcrumbs>\n      <BreadcrumbsList>\n        <BreadcrumbsItem>\n          <BreadcrumbsLink href="/">Home</BreadcrumbsLink>\n        </BreadcrumbsItem>\n        <BreadcrumbsSeparator />\n        <BreadcrumbsItem>\n          <BreadcrumbsLink href="/components/">Components</BreadcrumbsLink>\n        </BreadcrumbsItem>\n        <BreadcrumbsSeparator />\n        <BreadcrumbsItem>\n          <BreadcrumbsPage>Breadcrumbs</BreadcrumbsPage>\n        </BreadcrumbsItem>\n      </BreadcrumbsList>\n    </Breadcrumbs>\n  );\n}',
    examples: ["breadcrumbs-basic", "breadcrumbs-collapsed"],
    props: [
      { component: "Breadcrumbs", rows: breadcrumbsOwnProps, inherits: partsNote },
      { component: "BreadcrumbsSeparator", rows: breadcrumbsSeparatorProps },
      { component: "BreadcrumbsEllipsis", rows: breadcrumbsEllipsisOwnProps },
    ],
    keyboard: [{ keys: "Tab", action: "Moves between the links in the trail." }],
    accessibility:
      'Breadcrumbs is a navigation landmark named "Breadcrumbs" (set label to rename it) holding an ordered list. BreadcrumbsPage marks the current page with aria-current. Separators are hidden from screen readers, and their arrows point the other way in right-to-left pages.',
    motion: "Colours change over 150 ms; at once with reduced motion.",
  },
  {
    slug: "pagination",
    title: "Pagination",
    description: "Links to the pages of a long list, with the current page marked.",
    category: "navigation",
    registryName: "pagination",
    imports: [
      "Pagination",
      "PaginationEllipsis",
      "PaginationItem",
      "PaginationLink",
      "PaginationList",
      "PaginationNext",
      "PaginationPrevious",
      "paginationRange",
    ],
    usage:
      // biome-ignore lint/suspicious/noTemplateCurlyInString: the usage is source code to show
      'export function ResultsPages({ page }: { page: number }) {\n  const range = paginationRange({ page, pageCount: 12 });\n\n  return (\n    <Pagination>\n      <PaginationList>\n        <PaginationItem>\n          <PaginationPrevious href={`?page=${page - 1}`} disabled={page === 1} />\n        </PaginationItem>\n        {range.map((item, index) =>\n          item === "ellipsis" ? (\n            <PaginationItem key={`gap-after-${range[index - 1]}`}>\n              <PaginationEllipsis />\n            </PaginationItem>\n          ) : (\n            <PaginationItem key={item}>\n              <PaginationLink href={`?page=${item}`} current={item === page}>\n                {item}\n              </PaginationLink>\n            </PaginationItem>\n          ),\n        )}\n        <PaginationItem>\n          <PaginationNext href={`?page=${page + 1}`} disabled={page === 12} />\n        </PaginationItem>\n      </PaginationList>\n    </Pagination>\n  );\n}',
    examples: ["pagination-basic"],
    props: [
      { component: "Pagination", rows: paginationOwnProps, inherits: partsNote },
      { component: "PaginationLink", rows: paginationLinkProps },
      { component: "PaginationPrevious and PaginationNext", rows: paginationStepProps },
      { component: "PaginationEllipsis", rows: paginationEllipsisOwnProps },
      { component: "paginationRange()", rows: paginationRangeProps },
    ],
    keyboard: [{ keys: "Tab", action: "Moves between the page links." }],
    accessibility:
      'Pagination is a navigation landmark named "Pagination" (set label to rename it). Mark the current page with current, which sets aria-current="page". On small screens Previous and Next show only their arrows and keep their names. A disabled link is announced as unavailable, is left out of the Tab order and does nothing when clicked, whatever you pass to render. If you change the page without a reload, a Next with a plain href keeps the focus when the last page disables it. A router\'s link in render is replaced and loses it, so move the focus yourself, for example to the heading of the results. paginationRange keeps the number of entries steady, so the control doesn\'t change width from page to page.',
    motion: "Colours change over 150 ms; at once with reduced motion.",
  },
  {
    slug: "scroll-area",
    title: "Scroll Area",
    description: "A scrolling region with a slim scrollbar drawn in the theme.",
    category: "navigation",
    registryName: "scroll-area",
    imports: ["ScrollArea"],
    usage:
      'export function Tracking() {\n  const events = [\n    { status: "Out for delivery", when: "Today, 08:14", place: "Leeds" },\n    { status: "Arrived at the local depot", when: "Today, 05:40", place: "Leeds" },\n    { status: "Left the sorting centre", when: "Yesterday, 22:05", place: "Doncaster" },\n    { status: "Order received", when: "Monday, 09:47", place: "Bristol" },\n  ];\n\n  return (\n    <ScrollArea\n      aria-label="Tracking"\n      className="h-64 w-full max-w-sm rounded-md border border-border"\n    >\n      <div className="flex flex-col gap-4 p-4">\n        <p className="font-medium text-sm">Tracking for order #5306</p>\n        <ol className="flex flex-col gap-4">\n          {events.map((event) => (\n            <li key={event.when} className="flex flex-col gap-0.5">\n              <span className="font-medium text-sm">{event.status}</span>\n              <span className="text-muted-foreground text-xs">\n                {event.when}, {event.place}\n              </span>\n            </li>\n          ))}\n        </ol>\n      </div>\n    </ScrollArea>\n  );\n}',
    examples: ["scroll-area-basic", "scroll-area-horizontal"],
    props: [
      {
        component: "ScrollArea",
        rows: scrollAreaProps,
        inherits: everyPropOf("scroll-area", "Base UI Scroll Area"),
      },
    ],
    notes: [
      {
        id: "pinned-and-hidden",
        title: "Pinned buttons and hidden text",
        text: "To keep a button or a fade in place while the content scrolls, put it beside the Scroll Area, in a box with `position: relative`. Inside the Scroll Area, it scrolls away once the content has a form control with a `name`. If the content has visually hidden text of your own, wrap the content in a box with `position: relative`. Otherwise that text can add blank space at the end of the page.",
      },
    ],
    keyboard: [
      { keys: "Arrow keys", action: "Scroll the focused region." },
      { keys: "Page Up or Page Down", action: "Scrolls it by about a screen." },
      { keys: "Home or End", action: "Scrolls to the start or the end." },
    ],
    accessibility:
      "Once its content overflows, the scrolling region joins the Tab order, so keyboard users can scroll it. Name it with aria-label or aria-labelledby, or a screen reader has nothing to say when it stops there. The scrollbar is for the pointer and is hidden from screen readers. The region cuts off what reaches past its edge, so give content that holds controls some padding, or their focus rings are cut off too.",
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
    notes: [
      {
        id: "emoji",
        title: "Emoji",
        text: "Emoji inside Gradient Text turn into flat shapes in the gradient's colours. Put them next to it instead.",
      },
      {
        id: "whole-headings",
        title: "Whole headings",
        text: "Put Gradient Text inside the heading, as above. If you make it the heading with `render`, give it some padding at the bottom: with a tight line height the tails of g and y are cut off.",
      },
    ],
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
      'export function Hero() {\n  return (\n    <section style={{ position: "relative", isolation: "isolate", overflow: "hidden" }}>\n      <Aurora />\n      <h1>Welcome</h1>\n    </section>\n  );\n}',
    notes: [
      {
        id: "parent",
        title: "The parent it fills",
        text: 'Aurora fills its parent and sits behind the rest of its content. For that the parent needs `position: relative`, `isolation: isolate` and `overflow: hidden`. The code above sets them in `style`, which works in any project. With Tailwind, `className="relative isolate overflow-hidden"` does the same.',
      },
    ],
    examples: ["aurora-hero"],
    props: [{ component: "Aurora", rows: auroraProps, inherits: renderNote("div") }],
    accessibility:
      "Decorative: hidden from assistive tech, and clicks pass through it. Check your text's contrast over the brightest part of the light.",
    motion: `Three blurred layers drift using transform only; the blur is the costly part. ${pausesNote}`,
  },
  {
    slug: "line-chart",
    title: "Line Chart",
    description:
      "A trend over an ordered axis, with up to five series, any of which can fill the area beneath it.",
    category: "charts",
    registryName: "line-chart",
    imports: ["LineChart"],
    usage:
      'export function Visitors() {\n  const days = [\n    { day: "Mon", visitors: 120 },\n    { day: "Tue", visitors: 180 },\n    { day: "Wed", visitors: 150 },\n  ];\n\n  return (\n    <LineChart\n      data={days}\n      index="day"\n      series={[{ key: "visitors", label: "Visitors" }]}\n      label="Visitors per day"\n    />\n  );\n}',
    examples: ["line-chart-basic", "line-chart-comparison", "line-chart-gaps"],
    props: [
      { component: "LineChart", rows: lineChartProps, inherits: renderNote("figure") },
      { component: "LineChart series", rows: lineChartSeriesProps },
    ],
    notes: [
      layoutNote(
        'A Line Chart is 16rem tall. Pass `className` to change that, such as `h-80`, or `@4xl:h-72` to size it by the width of an `@container` around it. Without Tailwind, those classes do nothing or leave the plot no height: write `style={{ height: "20rem" }}` instead.',
        "The plot doesn't mirror in a right-to-left page, so the lines, axes and arrow keys follow the screen, while the legend, tooltip and table follow the page.",
      ),
      chartColoursNote,
    ],
    keyboard: [
      { keys: "Tab", action: "Moves to the plot, at the latest point, or at the one you left." },
      { keys: "Arrow Right or Arrow Up", action: "Moves to the next point." },
      { keys: "Arrow Left or Arrow Down", action: "Moves to the previous point." },
      { keys: "Page Up or Page Down", action: "Jumps a tenth of the points." },
      { keys: "Home or End", action: "Moves to the first or last point." },
      { keys: "Escape", action: "Hides the tooltip." },
    ],
    accessibility:
      "The chart is a figure named by label. Its plot is one stop in the Tab order: the arrow keys move from point to point, and screen readers read each point's label and values as they would a slider. Pointer users hover. Touch users tap or slide sideways, and the page still scrolls. A table of every value follows the plot for screen readers. Use description to say what the chart shows. Series differ in colour, line style and legend order, never in colour alone. Without locale, numbers are in US English until the page hydrates, then in the visitor's language.",
    motion: "Nothing animates in. The tooltip follows the pointer at once.",
  },
  {
    slug: "bar-chart",
    title: "Bar Chart",
    description: "Bars that compare categories or periods, as columns or as ranked rows.",
    category: "charts",
    registryName: "bar-chart",
    imports: ["BarChart"],
    usage:
      'export function OrdersByDay() {\n  const days = [\n    { day: "Mon", orders: 42 },\n    { day: "Tue", orders: 51 },\n    { day: "Wed", orders: 48 },\n  ];\n\n  return (\n    <BarChart\n      data={days}\n      index="day"\n      series={[{ key: "orders", label: "Orders" }]}\n      label="Orders by day"\n    />\n  );\n}',
    examples: [
      "bar-chart-basic",
      "bar-chart-grouped",
      "bar-chart-horizontal",
      "bar-chart-negative",
    ],
    props: [
      { component: "BarChart", rows: barChartProps, inherits: renderNote("figure") },
      { component: "BarChart series", rows: barChartSeriesProps },
    ],
    notes: [
      layoutNote(
        'A vertical Bar Chart is 16rem tall. Pass `className` to change that, such as `h-80`, or `@4xl:h-72` to size it by the width of an `@container` around it. Without Tailwind, those classes do nothing or leave the plot no height: write `style={{ height: "20rem" }}` instead. A horizontal one grows with its rows.',
        "Columns don't mirror in a right-to-left page, so they, the axes and the arrow keys follow the screen, while the legend, tooltip, table and horizontal bars follow the page.",
      ),
      chartColoursNote,
    ],
    keyboard: [
      { keys: "Tab", action: "Moves to the plot, at the latest bar, or at the one you left." },
      { keys: "Arrow Right or Arrow Up", action: "Moves to the next bar." },
      { keys: "Arrow Left or Arrow Down", action: "Moves to the previous bar." },
      { keys: "Page Up or Page Down", action: "Jumps a tenth of the bars." },
      { keys: "Home or End", action: "Moves to the first or last bar." },
      { keys: "Escape", action: "Hides the tooltip." },
    ],
    accessibility:
      "The chart is a figure named by label. Its plot is one stop in the Tab order: the arrow keys move from bar to bar, and screen readers read each bar's label and values as they would a slider. Pointer users hover. Touch users tap or slide sideways, and the page still scrolls. A table of every value follows the plot for screen readers. Use description to say what the chart shows. Series differ in colour, fill and legend order, never in colour alone. Without locale, numbers are in US English until the page hydrates, then in the visitor's language. Horizontal bars show every label and value as text, so nothing waits behind hover, and they add no tab stop.",
    motion: chartMotionNote("Bars"),
  },
  {
    slug: "donut-chart",
    title: "Donut Chart",
    description: "Parts of a whole as a ring, with a legend that lists each value and its share.",
    category: "charts",
    registryName: "donut-chart",
    imports: ["DonutChart"],
    usage:
      'export function TrafficSources() {\n  const sources = [\n    { source: "Search", visits: 4200 },\n    { source: "Direct", visits: 2600 },\n    { source: "Social", visits: 1500 },\n    { source: "Email", visits: 700 },\n  ];\n\n  return (\n    <DonutChart\n      data={sources}\n      index="source"\n      series={{ key: "visits", label: "Visits" }}\n      label="Traffic sources"\n    />\n  );\n}',
    examples: ["donut-chart-basic", "donut-chart-other"],
    props: [
      { component: "DonutChart", rows: donutChartProps, inherits: renderNote("figure") },
      { component: "DonutChart series", rows: donutChartSeriesProps },
    ],
    notes: [
      layoutNote(
        `A Donut Chart's ring grows with its chart, up to 12rem, and the legend sits beside it from 24rem of the chart's own width, or below it when narrower. In a wider chart the two stand at its start, with the space left over after them. To centre them side by side, give the chart just 24rem: \`className="mx-auto w-full max-w-sm"\`, or without Tailwind \`style={{ width: "100%", maxWidth: "24rem", marginInline: "auto" }}\`. Under 24rem, as with \`w-72\`, the ring stands in the middle, above the legend.`,
        "In a right-to-left page the legend follows the page, and the ring still runs clockwise.",
      ),
      chartColoursNote,
    ],
    accessibility:
      "The legend is a table of each segment's label, value and share, so the ring is never the only way in. Segments follow the legend's order, clockwise from the top. Hovering shows a segment in the centre, but nothing depends on it.",
    motion: chartMotionNote("Segments"),
  },
  {
    slug: "sparkline",
    title: "Sparkline",
    description: "The shape of a trend, small enough to sit beside a number.",
    category: "charts",
    registryName: "sparkline",
    imports: ["Sparkline"],
    usage:
      "export function WeeklySales() {\n  const sales = [1480, 1620, 1550, 1790, 1860, 2040, 2140];\n\n  return (\n    <p>\n      $12,480 <Sparkline data={sales} /> up 8% on last week\n    </p>\n  );\n}",
    examples: ["sparkline-basic", "sparkline-area"],
    props: [{ component: "Sparkline", rows: sparklineProps, inherits: renderNote("span") }],
    notes: [
      {
        id: "layout",
        title: "Size and layout",
        text: "A Sparkline is 6rem wide and 2rem tall, in line with the text around it. Pass `className` to change that, such as `h-6 w-16`. Without Tailwind, set `width` and `height` in `style` instead. To fill what text leaves of a flex row, use `flex-1`: `w-full` would push the text or the line out of it. The line runs from the lowest value to the highest, not from zero, so a small change can fill the whole height. It doesn't mirror in right-to-left pages, so time runs left to right.",
      },
      chartColoursNote,
    ],
    accessibility:
      'Without label, aria-label or aria-labelledby it is decorative and hidden from assistive tech, so say the number and its trend in text beside it. With one of them it is an image with that name, so let the name say the trend, such as "Revenue, rising over 30 days". To link it, put it inside a link instead of rendering it as one.',
    motion: "It doesn't move.",
  },
];
