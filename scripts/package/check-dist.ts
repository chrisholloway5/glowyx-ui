/**
 * Verifies packages/ui/dist after a build. It only reads; it never fixes.
 * Exits non-zero with one line per problem, or prints `dist ok (<n> files)`.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { startsWithUseClient } from "../registry/lib.ts";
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

// Prebuilt route: the utilities and both modes' tokens, without Tailwind's
// preflight reset (its `*,:after,:before` rule), so the host page keeps its base styles.
const styles = existsSync(join(dist, "styles.css"))
  ? readFileSync(join(dist, "styles.css"), "utf8")
  : "";
if (styles) {
  if (!styles.includes(".bg-primary{")) problems.push("dist/styles.css lacks .bg-primary");
  if (!/\.dark\s?\{/.test(styles)) problems.push("dist/styles.css lacks the .dark token block");
  // Classes that only tests use (className overrides) must not ship.
  if (styles.includes(".bg-red-500")) problems.push("dist/styles.css contains test-only classes");
  if (/\*\s*,\s*:?:after\s*,\s*:?:before/.test(styles)) {
    problems.push("dist/styles.css contains Tailwind's preflight reset");
  }
}

/**
 * Tailwind route: compile `@import "tailwindcss"; @import "<dist>/theme.css";` as a
 * Tailwind v4 app would. `source(none)` turns off scanning the app itself, so any
 * component class in the output was found through theme.css's own `@source`.
 */
async function compileTailwindRoute(): Promise<string> {
  const { compile } = await import("@tailwindcss/node");
  const { Scanner } = await import("@tailwindcss/oxide");
  const theme = join(dist, "theme.css").split(sep).join("/");
  const input = `@import "tailwindcss" source(none);\n@import "${theme}";\n`;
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
const declared = new Set<string>();
const indexTypes = existsSync(join(dist, "index.d.ts"))
  ? readFileSync(join(dist, "index.d.ts"), "utf8")
  : "";
for (const [, names] of indexTypes.matchAll(/export\s*(?:type\s*)?\{([^}]*)\}/g)) {
  for (const name of (names ?? "").split(",")) declared.add(name.replace(/^\s*type\s+/, "").trim());
}
const api = [
  "Button",
  "buttonVariants",
  "Input",
  "Card",
  "Dialog",
  "DialogContent",
  "GradientText",
  "Aurora",
  "useReducedMotion",
  "useInView",
  "usePageVisible",
  "ButtonProps",
  "ButtonOwnProps",
  "InputProps",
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
  "SelectLabel",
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
  "CardContent",
  "CardDescription",
  "CardFooter",
  "CardHeader",
  "CardPartProps",
  "CardTitle",
  "ComboboxContentProps",
  "ComboboxEmptyProps",
  "ComboboxGroupLabelProps",
  "ComboboxGroupProps",
  "ComboboxItemProps",
  "ComboboxListProps",
  "ComboboxSeparatorProps",
  "DialogClose",
  "DialogContentProps",
  "DialogDescription",
  "DialogFooter",
  "DialogHeader",
  "DialogPartProps",
  "DialogTitle",
  "DialogTrigger",
  "DialogProps",
  "FieldDescriptionProps",
  "FieldItemProps",
  "FieldLabelProps",
  "FieldsetLegendProps",
  "FieldsetProps",
  "SelectGroupLabelProps",
  "SelectGroupProps",
  "SelectItemProps",
  "SelectLabelProps",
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
  "AlertDialogPartProps",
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
  "DrawerPartProps",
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
  "Toast",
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

// What npm would publish: dist and package.json, plus the README and LICENSE npm shows on the
// package page and an MIT package must carry. Nothing else, such as sources or tests.
const pack = spawnSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
  cwd: join(dist, ".."),
  encoding: "utf8",
  shell: process.platform === "win32",
});
const packed = new Set<string>(
  pack.status === 0
    ? (JSON.parse(pack.stdout) as { files: { path: string }[] }[])[0]?.files.map((f) => f.path)
    : [],
);
if (pack.status !== 0) problems.push(`npm pack --dry-run failed: ${pack.stderr.trim()}`);
for (const required of ["package.json", "README.md", "LICENSE"]) {
  if (pack.status === 0 && !packed.has(required))
    problems.push(`the npm tarball lacks ${required}`);
}
for (const path of packed) {
  if (!/^(dist\/|package\.json$|README\.md$|LICENSE$)/.test(path)) {
    problems.push(`the npm tarball should not contain ${path}`);
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}
console.log(`dist ok (${files.length} files)`);
