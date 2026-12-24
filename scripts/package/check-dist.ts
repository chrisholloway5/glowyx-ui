/**
 * Verifies packages/ui/dist after a build. It only reads; it never fixes.
 * Exits non-zero with one line per problem, or prints `dist ok (<n> files)`.
 * check-package.ts checks the packed file.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative, sep } from "node:path";
import { startsWithUseClient } from "../registry/lib.ts";
import { type Exports, entryPointProblems, exportedNames, extraNames } from "./entry-points.ts";
import { unscopedSelectors } from "./scope-css.ts";
import { serverSafeProblems } from "./server-safe.ts";

/**
 * The components and hooks with no state, no effects and no handlers: they have no "use client", so
 * a server component renders them and the page ships none of their code.
 */
const serverSafe = [
  "dist/components/ui/alert.js",
  "dist/components/ui/badge.js",
  "dist/components/ui/breadcrumbs.js",
  "dist/components/ui/card.js",
  "dist/components/ui/kbd.js",
  "dist/components/ui/label.js",
  "dist/components/ui/pagination.js",
  "dist/components/ui/skeleton.js",
  "dist/components/ui/spinner.js",
  "dist/hooks/use-part.js",
];

const dist = join(import.meta.dirname, "..", "..", "packages", "ui", "dist");
const problems: string[] = [];

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function rel(path: string): string {
  return `dist/${relative(dist, path).split(sep).join("/")}`;
}

for (const required of ["index.js", "index.d.ts", "styles.css", "theme.css", "tokens.css"]) {
  if (!existsSync(join(dist, required))) problems.push(`missing dist/${required}`);
}
// Blocks import this package, so only the registry ships them.
if (existsSync(join(dist, "blocks"))) problems.push("dist/blocks must not exist");

const files = walk(dist);
const scripts = files.filter((file) => file.endsWith(".js"));

const sources = new Map(scripts.map((file) => [rel(file), readFileSync(file, "utf8")]));
problems.push(...serverSafeProblems(sources, serverSafe));

for (const [path, source] of sources) {
  // lib/ holds plain functions a server component may call, such as buttonVariants.
  if (path.startsWith("dist/lib/") && startsWithUseClient(source)) {
    problems.push(`${path} starts with "use client", so server components could not call it`);
  }

  for (const [, specifier] of source.matchAll(/\bfrom\s*["']([^"']+)["']/g)) {
    if (!specifier) continue;
    if (specifier.startsWith("@/"))
      problems.push(`${path} imports the source alias "${specifier}"`);
    if (specifier.startsWith(".") && !specifier.endsWith(".js")) {
      problems.push(`${path} imports "${specifier}" without a .js extension`);
    }
  }
}

// Prebuilt route: the utilities and both modes' tokens, and nothing that could match an element of
// the host page, such as a utility of its own name or Tailwind's preflight reset.
const styles = existsSync(join(dist, "styles.css"))
  ? readFileSync(join(dist, "styles.css"), "utf8")
  : "";
if (styles) {
  if (!styles.includes(".bg-primary:where(")) problems.push("dist/styles.css lacks .bg-primary");
  if (!/\.dark\s?\{/.test(styles)) problems.push("dist/styles.css lacks the .dark token block");
  // Classes that only tests use (className overrides) must not ship.
  if (styles.includes(".bg-red-500")) problems.push("dist/styles.css contains test-only classes");
  // Words in the source that Tailwind takes for classes: build.css leaves them out.
  for (const name of ["container", "hidden", "table"]) {
    if (new RegExp(`\\.${name}[:{,]`).test(styles)) {
      problems.push(`dist/styles.css has .${name}, which no component uses`);
    }
  }
  for (const selector of unscopedSelectors(styles)) {
    problems.push(`dist/styles.css could restyle the host page: ${selector} isn't limited to ours`);
  }
}

// Tailwind's own theme is written into the utilities. As variables on the root, its --spacing and
// --text-sm would change the page's own, or be changed by them. --radius is a token of ours, and
// reading a variable with a fallback, as Donut Chart does, needs no definition.
const tailwindTheme = new Set(
  readFileSync(createRequire(import.meta.url).resolve("tailwindcss/theme.css"), "utf8").match(
    /--[\w-]+(?=:)/g,
  ),
);
tailwindTheme.delete("--radius");
for (const [path, source] of [...sources, ["dist/styles.css", styles] as const]) {
  const used = new Set(
    Array.from(
      source.matchAll(/var\((--[\w-]+)\)|[{;](--[\w-]+):/g),
      ([, read, set]) => read ?? set,
    ),
  );
  for (const name of used) {
    if (name && tailwindTheme.has(name)) {
      problems.push(`${path} uses Tailwind's own variable ${name}`);
    }
  }
}

// A keyframe name belongs to the whole page, so ours start with "glowyx-".
for (const [rule] of styles.matchAll(/@keyframes [\w-]+|\banimation:[^;}]+/g)) {
  if (rule !== "animation:none" && !/\bglowyx-/.test(rule)) {
    problems.push(`dist/styles.css has "${rule}", a keyframe name the page may use too`);
  }
}

/**
 * Tailwind route: compile `@import "tailwindcss"; @import "glowyx-ui/theme.css";` as a
 * Tailwind v4 app would. `source(none)` turns off scanning the app itself, so any
 * component class in the output was found through theme.css's own `@source`.
 */
async function compileTailwindRoute(): Promise<string> {
  const { compile } = await import("@tailwindcss/node");
  const { Scanner } = await import("@tailwindcss/oxide");
  const input = `@import "tailwindcss" source(none);\n@import "glowyx-ui/theme.css";\n`;
  const compiler = await compile(input, { base: join(dist, ".."), onDependency: () => {} });
  const scanner = new Scanner({ sources: compiler.sources });
  return compiler.build(scanner.scan());
}

if (existsSync(join(dist, "theme.css"))) {
  const routed = await compileTailwindRoute();
  if (!routed.includes(".bg-primary")) {
    problems.push("theme.css route: Tailwind did not generate .bg-primary from dist");
  }
}

// Public API: everything the docs' props tables and users import.
const indexTypes = existsSync(join(dist, "index.d.ts"))
  ? readFileSync(join(dist, "index.d.ts"), "utf8")
  : "";
const declared = new Set(exportedNames(indexTypes));
const api = [
  "Button",
  "buttonVariants",
  "Input",
  "Card",
  "Dialog",
  "DialogContent",
  "GradientText",
  "Aurora",
  "DirectionProvider",
  "DirectionProviderProps",
  "useReducedMotion",
  "useInView",
  "usePageVisible",
  "ButtonProps",
  "ButtonOwnProps",
  "InputProps",
  "InputOwnProps",
  "Textarea",
  "TextareaProps",
  "TextareaOwnProps",
  "Checkbox",
  "CheckboxProps",
  "CheckboxGroup",
  "CheckboxGroupProps",
  "RadioGroup",
  "RadioGroupProps",
  "RadioGroupItem",
  "RadioGroupItemProps",
  "Combobox",
  "ComboboxProps",
  "ComboboxInput",
  "ComboboxInputProps",
  "ComboboxContent",
  "ComboboxList",
  "ComboboxItem",
  "ComboboxEmpty",
  "ComboboxGroup",
  "ComboboxGroupLabel",
  "ComboboxSeparator",
  "Select",
  "SelectProps",
  "SelectFieldLabel",
  "SelectTrigger",
  "SelectValue",
  "SelectValueProps",
  "SelectContent",
  "SelectContentProps",
  "SelectItem",
  "SelectGroup",
  "SelectGroupLabel",
  "SelectSeparator",
  "Slider",
  "SliderProps",
  "SliderOwnProps",
  "SliderLabel",
  "SliderValue",
  "Switch",
  "SwitchProps",
  "NumberField",
  "NumberFieldProps",
  "NumberFieldOwnProps",
  "Toggle",
  "ToggleProps",
  "ToggleOwnProps",
  "ToggleGroup",
  "ToggleGroupProps",
  "Label",
  "LabelProps",
  "Field",
  "FieldLabel",
  "FieldDescription",
  "FieldError",
  "FieldItem",
  "Fieldset",
  "FieldsetLegend",
  "FieldProps",
  "FieldErrorProps",
  "GradientTextOwnProps",
  "AuroraOwnProps",
  "AuroraProps",
  "GradientTextProps",
  "CardAction",
  "CardActionProps",
  "CardContent",
  "CardContentProps",
  "CardDescription",
  "CardDescriptionProps",
  "CardFooter",
  "CardFooterProps",
  "CardHeader",
  "CardHeaderProps",
  "CardProps",
  "CardTitle",
  "CardTitleProps",
  "ComboboxContentProps",
  "ComboboxEmptyProps",
  "ComboboxGroupLabelProps",
  "ComboboxGroupProps",
  "ComboboxItemProps",
  "ComboboxListProps",
  "ComboboxSeparatorProps",
  "DialogClose",
  "DialogCloseProps",
  "DialogContentProps",
  "DialogDescription",
  "DialogDescriptionProps",
  "DialogFooter",
  "DialogFooterProps",
  "DialogHeader",
  "DialogHeaderProps",
  "DialogTitle",
  "DialogTitleProps",
  "DialogTrigger",
  "DialogTriggerProps",
  "DialogProps",
  "FieldDescriptionProps",
  "FieldItemProps",
  "FieldLabelProps",
  "FieldsetLegendProps",
  "FieldsetProps",
  "Form",
  "FormProps",
  "SelectGroupLabelProps",
  "SelectGroupProps",
  "SelectItemProps",
  "SelectFieldLabelProps",
  "SelectSeparatorProps",
  "SelectTriggerProps",
  "SliderLabelProps",
  "SliderValueProps",
  "UseInViewOptions",
  "Alert",
  "AlertTitle",
  "AlertDescription",
  "AlertOwnProps",
  "AlertProps",
  "AlertTitleProps",
  "AlertDescriptionProps",
  "AlertDialog",
  "AlertDialogTrigger",
  "AlertDialogContent",
  "AlertDialogHeader",
  "AlertDialogFooter",
  "AlertDialogTitle",
  "AlertDialogDescription",
  "AlertDialogClose",
  "AlertDialogProps",
  "AlertDialogTriggerProps",
  "AlertDialogContentProps",
  "AlertDialogHeaderProps",
  "AlertDialogFooterProps",
  "AlertDialogTitleProps",
  "AlertDialogDescriptionProps",
  "AlertDialogCloseProps",
  "Drawer",
  "DrawerTrigger",
  "DrawerContent",
  "DrawerHeader",
  "DrawerFooter",
  "DrawerTitle",
  "DrawerDescription",
  "DrawerClose",
  "DrawerSide",
  "DrawerProps",
  "DrawerTriggerProps",
  "DrawerContentProps",
  "DrawerHeaderProps",
  "DrawerFooterProps",
  "DrawerTitleProps",
  "DrawerDescriptionProps",
  "DrawerCloseProps",
  "Popover",
  "PopoverTrigger",
  "PopoverContent",
  "PopoverTitle",
  "PopoverDescription",
  "PopoverClose",
  "PopoverProps",
  "PopoverTriggerProps",
  "PopoverContentProps",
  "PopoverTitleProps",
  "PopoverDescriptionProps",
  "PopoverCloseProps",
  "TooltipProvider",
  "Tooltip",
  "TooltipTrigger",
  "TooltipContent",
  "TooltipProviderProps",
  "TooltipProps",
  "TooltipTriggerProps",
  "TooltipContentProps",
  "PreviewCard",
  "PreviewCardTrigger",
  "PreviewCardContent",
  "PreviewCardProps",
  "PreviewCardTriggerProps",
  "PreviewCardContentProps",
  "Menu",
  "MenuTrigger",
  "MenuContent",
  "MenuItem",
  "MenuLinkItem",
  "MenuCheckboxItem",
  "MenuRadioGroup",
  "MenuRadioItem",
  "MenuGroup",
  "MenuGroupLabel",
  "MenuSeparator",
  "MenuSub",
  "MenuSubTrigger",
  "MenuShortcut",
  "MenuProps",
  "MenuTriggerProps",
  "MenuContentProps",
  "MenuItemProps",
  "MenuLinkItemProps",
  "MenuCheckboxItemProps",
  "MenuRadioGroupProps",
  "MenuRadioItemProps",
  "MenuGroupProps",
  "MenuGroupLabelProps",
  "MenuSeparatorProps",
  "MenuSubProps",
  "MenuSubTriggerProps",
  "MenuShortcutProps",
  "ContextMenu",
  "ContextMenuTrigger",
  "ContextMenuContent",
  "ContextMenuProps",
  "ContextMenuTriggerProps",
  "ContextMenuContentProps",
  "Toaster",
  "toast",
  "ToasterOwnProps",
  "ToasterProps",
  "ToastOptions",
  "ToastPosition",
  "ToastPromiseMessages",
  "Tabs",
  "TabsContent",
  "TabsContentProps",
  "TabsList",
  "TabsListProps",
  "TabsProps",
  "TabsTrigger",
  "TabsTriggerProps",
  "Accordion",
  "AccordionContent",
  "AccordionContentProps",
  "AccordionItem",
  "AccordionItemProps",
  "AccordionProps",
  "AccordionTrigger",
  "AccordionTriggerProps",
  "Collapsible",
  "CollapsibleContent",
  "CollapsibleContentProps",
  "CollapsibleProps",
  "CollapsibleTrigger",
  "CollapsibleTriggerProps",
  "Breadcrumbs",
  "BreadcrumbsEllipsis",
  "BreadcrumbsEllipsisOwnProps",
  "BreadcrumbsEllipsisProps",
  "BreadcrumbsItem",
  "BreadcrumbsItemProps",
  "BreadcrumbsLink",
  "BreadcrumbsLinkProps",
  "BreadcrumbsList",
  "BreadcrumbsListProps",
  "BreadcrumbsOwnProps",
  "BreadcrumbsPage",
  "BreadcrumbsPageProps",
  "BreadcrumbsProps",
  "BreadcrumbsSeparator",
  "BreadcrumbsSeparatorProps",
  "Pagination",
  "PaginationEllipsis",
  "PaginationEllipsisOwnProps",
  "PaginationEllipsisProps",
  "PaginationItem",
  "PaginationItemProps",
  "PaginationLink",
  "PaginationLinkOwnProps",
  "PaginationLinkProps",
  "PaginationList",
  "PaginationListProps",
  "PaginationNext",
  "PaginationNextProps",
  "PaginationOwnProps",
  "PaginationPrevious",
  "PaginationPreviousProps",
  "PaginationProps",
  "PaginationStepOwnProps",
  "paginationRange",
  "PaginationRangeItem",
  "PaginationRangeOptions",
  "ScrollArea",
  "ScrollAreaProps",
  "Badge",
  "BadgeOwnProps",
  "BadgeProps",
  "Kbd",
  "KbdProps",
  "Separator",
  "SeparatorProps",
  "Avatar",
  "AvatarFallback",
  "AvatarFallbackProps",
  "AvatarGroup",
  "AvatarGroupProps",
  "AvatarImage",
  "AvatarImageProps",
  "AvatarProps",
  "Table",
  "TableBody",
  "TableBodyProps",
  "TableCaption",
  "TableCaptionProps",
  "TableCell",
  "TableCellProps",
  "TableFooter",
  "TableFooterProps",
  "TableHead",
  "TableHeader",
  "TableHeaderProps",
  "TableHeadOwnProps",
  "TableHeadProps",
  "TableProps",
  "TableRow",
  "TableRowProps",
  "TableSortButton",
  "TableSortButtonProps",
  "Progress",
  "ProgressLabel",
  "ProgressLabelProps",
  "ProgressProps",
  "ProgressValue",
  "ProgressValueProps",
  "Skeleton",
  "SkeletonProps",
  "Spinner",
  "SpinnerOwnProps",
  "SpinnerProps",
  "ChartSeries",
  "NumericKey",
  "LineChart",
  "LineChartOwnProps",
  "LineChartProps",
  "LineChartSeries",
  "BarChart",
  "BarChartOwnProps",
  "BarChartProps",
  "DonutChart",
  "DonutChartOwnProps",
  "DonutChartProps",
  "Sparkline",
  "SparklineOwnProps",
  "SparklineProps",
];
// buttonVariants must reach users from a directive-free module, or a Next.js server
// component that styles a link with it would get an uncallable client reference.
const indexJs = existsSync(join(dist, "index.js"))
  ? readFileSync(join(dist, "index.js"), "utf8")
  : "";
const variantsExport =
  /export\s*\{[^}]*\bbuttonVariants\b[^}]*\}\s*from\s*"\.\/lib\/button-variants\.js"/;
if (indexJs && !variantsExport.test(indexJs)) {
  problems.push("dist/index.js must export buttonVariants from ./lib/button-variants.js");
}
for (const name of api) {
  if (indexTypes && !declared.has(name)) problems.push(`dist/index.d.ts does not export ${name}`);
}
// The other direction: an export nobody listed is an export nobody checked.
const listed = new Set(api);
for (const name of declared) {
  if (name && !listed.has(name)) problems.push(`api lacks ${name}`);
}

const manifest: { version: string; exports: Exports } = JSON.parse(
  readFileSync(join(dist, "..", "package.json"), "utf8"),
);
const written = new Set(["./package.json", ...files.map((file) => `./${rel(file)}`)]);
problems.push(...entryPointProblems(manifest.exports, indexJs, written));

// A path gives everything its file exports, so a helper in a component's file would be public API.
const pathTypes = new Map(
  Object.entries(manifest.exports).flatMap(([path, entry]) => {
    const types = typeof entry === "string" ? undefined : entry.types;
    if (!types || !written.has(types)) return [];
    return [[path, readFileSync(join(dist, "..", types), "utf8")] as const];
  }),
);
const extras = new Set(extraNames(pathTypes, indexTypes));
// Two are still to be settled, one way or the other. They are excused only until the version is a
// real one.
const unsettled = new Set(
  manifest.version === "0.0.0" ? ["./menu menuContentClasses", "./toggle toggleVariants"] : [],
);
for (const extra of extras) {
  if (!unsettled.has(extra)) {
    const [path, name] = extra.split(" ");
    problems.push(
      `package.json's "${path}" makes ${name} public: export it from the index, or move it to src/lib`,
    );
  }
}
for (const extra of unsettled) {
  if (!extras.has(extra)) problems.push(`check-dist.ts no longer needs to excuse "${extra}"`);
}

if (problems.length > 0) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}
console.log(`dist ok (${files.length} files)`);
