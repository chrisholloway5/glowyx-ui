import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "glowyx-ui";
import { Fragment, type ReactNode } from "react";
import { InlineCode } from "../site/prose";

interface NameRow {
  /** Names in shadcn/ui: parts, props or values. */
  shadcn: string[];
  /** What to write instead. */
  glowyx: string[];
  note?: ReactNode;
}

/**
 * Where shadcn/ui's names and ours differ. The first three rows are in most code that comes from
 * there; the other parts have the same names in both.
 */
export const shadcnNames: NameRow[] = [
  {
    shadcn: ["asChild"],
    glowyx: ["render={<Button />}"],
    note: (
      <>
        On a trigger. The text stays in the trigger, not in the Button. For a link that looks like a
        Button, write <InlineCode>{"<a className={buttonVariants()}>"}</InlineCode> instead.
      </>
    ),
  },
  {
    shadcn: ["onSelect"],
    glowyx: ["onClick"],
    note: (
      <>
        On a menu item. <InlineCode>onSelect</InlineCode> gives no error there, and never runs.
      </>
    ),
  },
  {
    shadcn: ["<Select>"],
    glowyx: ["<Select items={…}>"],
    note: (
      <>
        Such as <InlineCode>{'{ pro: "Pro" }'}</InlineCode>. Without it, a closed Select shows the
        value, not its label. Its <InlineCode>onValueChange</InlineCode> can give{" "}
        <InlineCode>null</InlineCode>: TypeScript refuses{" "}
        <InlineCode>onValueChange={"{setPlan}"}</InlineCode> until your state can hold it too.
      </>
    ),
  },
  {
    shadcn: ["data-[state=active]:", "data-[state=checked]:", "data-[state=on]:"],
    glowyx: ["data-active:", "data-checked:", "data-pressed:"],
    note: (
      <>
        In your own classes: for a tab; for a Checkbox, a Switch or a radio button; and for a
        Toggle. No part here has <InlineCode>data-state</InlineCode>, so the old classes give no
        error and do nothing.
      </>
    ),
  },
  {
    shadcn: ["data-[state=open]:"],
    glowyx: ["data-open:", "data-popup-open:", "data-panel-open:"],
    note: "The first on what opens, the second on a popup's trigger, the third on the trigger of an Accordion or Collapsible.",
  },
  {
    shadcn: ['data-state="selected"'],
    glowyx: ["data-selected"],
    note: "On a TableRow, which takes both.",
  },
  {
    shadcn: ["DropdownMenu", "DropdownMenuItem"],
    glowyx: ["Menu", "MenuItem"],
    note: "The other parts lose Dropdown in the same way.",
  },
  {
    shadcn: ["DropdownMenuSubContent"],
    glowyx: ["MenuContent"],
    note: (
      <>
        Inside <InlineCode>MenuSub</InlineCode>.
      </>
    ),
  },
  {
    shadcn: ["ContextMenuItem", "ContextMenuSeparator"],
    glowyx: ["MenuItem", "MenuSeparator"],
    note: (
      <>
        <InlineCode>ContextMenuContent</InlineCode> holds the same parts as{" "}
        <InlineCode>MenuContent</InlineCode>.
      </>
    ),
  },
  {
    shadcn: ["DropdownMenuLabel", "ComboboxLabel", "SelectLabel"],
    glowyx: ["MenuGroupLabel", "ComboboxGroupLabel", "SelectGroupLabel"],
    note: (
      <>
        Only inside a <InlineCode>MenuGroup</InlineCode>, <InlineCode>ComboboxGroup</InlineCode> or{" "}
        <InlineCode>SelectGroup</InlineCode>: anywhere else, the popup throws when it opens. To
        label the Select itself, use <InlineCode>SelectFieldLabel</InlineCode>.
      </>
    ),
  },
  {
    shadcn: ["Sheet"],
    glowyx: ["Drawer"],
    note: (
      <>
        Put <InlineCode>side</InlineCode> on Drawer, not on its content.
      </>
    ),
  },
  {
    shadcn: ["AlertDialogAction", "AlertDialogCancel"],
    glowyx: ["AlertDialogClose"],
    note: (
      <>
        For both. Pass your Button to <InlineCode>render</InlineCode>.
      </>
    ),
  },
  { shadcn: ["Breadcrumb", "BreadcrumbItem"], glowyx: ["Breadcrumbs", "BreadcrumbsItem"] },
  { shadcn: ["PaginationContent"], glowyx: ["PaginationList"] },
  {
    shadcn: ["isActive"],
    glowyx: ["current"],
    note: (
      <>
        On <InlineCode>PaginationLink</InlineCode>.
      </>
    ),
  },
  {
    shadcn: ["ToggleGroupItem"],
    glowyx: ["Toggle"],
    note: (
      <>
        A ToggleGroup&apos;s value is always a list. For{" "}
        <InlineCode>{'type="multiple"'}</InlineCode>, write <InlineCode>multiple</InlineCode>.
      </>
    ),
  },
  { shadcn: ["FieldSet", "FieldLegend"], glowyx: ["Fieldset", "FieldsetLegend"] },
  {
    shadcn: ['variant="destructive"'],
    glowyx: ['variant="error"'],
    note: (
      <>
        On Badge and Alert. Button and <InlineCode>MenuItem</InlineCode> keep{" "}
        <InlineCode>destructive</InlineCode>.
      </>
    ),
  },
  {
    shadcn: ['size="default"'],
    glowyx: ['size="md"'],
    note: (
      <>
        Button, Toggle and SelectTrigger take both. Button also has <InlineCode>icon-xs</InlineCode>
        , <InlineCode>icon-sm</InlineCode> and <InlineCode>icon-lg</InlineCode>.
      </>
    ),
  },
  {
    shadcn: ["dialog-overlay"],
    glowyx: ["dialog-backdrop"],
    note: (
      <>
        The <InlineCode>data-slot</InlineCode> in Dialog.
      </>
    ),
  },
  {
    shadcn: ['<AccordionContent className="flex gap-4">'],
    glowyx: ['<AccordionContent><div className="flex gap-4">'],
    note: "Other classes work on AccordionContent itself. A layout needs a box of its own.",
  },
];

function Codes({ codes }: { codes: string[] }) {
  return codes.map((code, index) => (
    <Fragment key={code}>
      {index > 0 ? ", " : null}
      <InlineCode>{code}</InlineCode>
    </Fragment>
  ));
}

/** On a phone two columns would break every name, so each cell is a line with its column's name before it. */
const cell =
  "align-top leading-7 max-sm:grid max-sm:grid-cols-[4.5rem_minmax(0,1fr)] max-sm:gap-x-3 max-sm:p-0 max-sm:before:text-muted-foreground max-sm:before:text-xs max-sm:before:leading-7";

export function ShadcnNames() {
  return (
    <Table aria-label="Names that differ from shadcn/ui" className="max-sm:block">
      <TableHeader className="max-sm:sr-only">
        <TableRow>
          <TableHead scope="col">shadcn/ui</TableHead>
          <TableHead scope="col">Glowyx UI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className="max-sm:block">
        {shadcnNames.map((row) => (
          <TableRow key={row.shadcn.join()} className="max-sm:block max-sm:py-3">
            <TableCell className={`${cell} max-sm:before:content-['shadcn/ui'/'']`}>
              <div className="col-start-2">
                <Codes codes={row.shadcn} />
              </div>
            </TableCell>
            <TableCell className={`${cell} max-sm:before:content-['Glowyx_UI'/'']`}>
              <div className="col-start-2">
                <Codes codes={row.glowyx} />
                {row.note ? (
                  <p className="mt-1 text-pretty text-muted-foreground leading-5">{row.note}</p>
                ) : null}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
