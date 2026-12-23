import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "glowyx-ui";
import { Fragment } from "react";
import { InlineCode } from "../../../site/prose";

interface NameRow {
  /** Names in shadcn/ui: parts, props or values. */
  shadcn: string[];
  /** What to write instead. */
  glowyx: string[];
  note?: string;
}

/** Where a name of shadcn/ui's differs from ours. The other parts have the same names in both. */
export const shadcnNames: NameRow[] = [
  {
    shadcn: ["DropdownMenu", "DropdownMenuItem"],
    glowyx: ["Menu", "MenuItem"],
    note: "The other parts lose Dropdown in the same way.",
  },
  { shadcn: ["DropdownMenuSubContent"], glowyx: ["MenuContent"], note: "Inside MenuSub." },
  {
    shadcn: ["ContextMenuItem", "ContextMenuSeparator"],
    glowyx: ["MenuItem", "MenuSeparator"],
    note: "ContextMenuContent holds the same parts as MenuContent.",
  },
  {
    shadcn: ["DropdownMenuLabel", "ComboboxLabel", "SelectLabel"],
    glowyx: ["MenuGroupLabel", "ComboboxGroupLabel", "SelectGroupLabel"],
    note: "To label the Select itself, use SelectFieldLabel.",
  },
  { shadcn: ["HoverCard"], glowyx: ["PreviewCard"] },
  {
    shadcn: ["Sheet"],
    glowyx: ["Drawer"],
    note: "side goes on Drawer, not on its content.",
  },
  {
    shadcn: ["AlertDialogAction", "AlertDialogCancel"],
    glowyx: ["AlertDialogClose"],
    note: "For both. Pass your Button to its render prop.",
  },
  { shadcn: ["Breadcrumb", "BreadcrumbItem"], glowyx: ["Breadcrumbs", "BreadcrumbsItem"] },
  { shadcn: ["PaginationContent"], glowyx: ["PaginationList"] },
  { shadcn: ["isActive"], glowyx: ["current"], note: "On PaginationLink." },
  { shadcn: ["ToggleGroupItem"], glowyx: ["Toggle"] },
  { shadcn: ["FieldSet", "FieldLegend"], glowyx: ["Fieldset", "FieldsetLegend"] },
  {
    shadcn: ['variant="destructive"'],
    glowyx: ['variant="error"'],
    note: "On Badge and Alert. Button and MenuItem keep destructive.",
  },
  {
    shadcn: ['size="default"'],
    glowyx: ['size="md"'],
    note: "Button takes both, and icon-xs, icon-sm and icon-lg as well.",
  },
  { shadcn: ["dialog-overlay"], glowyx: ["dialog-backdrop"], note: "The data-slot in Dialog." },
];

function Codes({ codes }: { codes: string[] }) {
  return codes.map((code, index) => (
    <Fragment key={code}>
      {index > 0 ? ", " : null}
      <InlineCode>{code}</InlineCode>
    </Fragment>
  ));
}

export function ShadcnNames() {
  return (
    <Table aria-label="Names that differ from shadcn/ui">
      <TableHeader>
        <TableRow>
          <TableHead scope="col">shadcn/ui</TableHead>
          <TableHead scope="col">Glowyx UI</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {shadcnNames.map((row) => (
          <TableRow key={row.shadcn.join()}>
            <TableCell className="align-top leading-7">
              <Codes codes={row.shadcn} />
            </TableCell>
            <TableCell className="align-top leading-7">
              <Codes codes={row.glowyx} />
              {row.note ? <p className="text-muted-foreground">{row.note}</p> : null}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
