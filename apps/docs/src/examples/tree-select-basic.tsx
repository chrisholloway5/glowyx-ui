"use client";

import { Field, FieldLabel, TreeSelect, TreeSelectContent, TreeSelectTrigger } from "glowyx-ui";
import { FolderIcon, FolderOpenIcon } from "lucide-react";

const folders = [
  {
    value: "clients",
    label: "Clients",
    children: [
      {
        value: "clients/bakery",
        label: "Corner bakery",
        children: [
          { value: "clients/bakery/menu", label: "Menu" },
          { value: "clients/bakery/signs", label: "Shop signs" },
        ],
      },
      { value: "clients/school", label: "Music school" },
    ],
  },
  {
    value: "office",
    label: "Office",
    children: [
      { value: "office/invoices", label: "Invoices" },
      { value: "office/contracts", label: "Contracts" },
    ],
  },
  { value: "archive", label: "Archive" },
];

export default function TreeSelectBasic() {
  return (
    <Field name="folder" className="w-full max-w-xs">
      <FieldLabel>Move to</FieldLabel>
      <TreeSelect options={folders} defaultValue="clients/bakery/menu">
        <TreeSelectTrigger placeholder="Choose a folder" />
        <TreeSelectContent
          renderLabel={({ label }, { open }) => {
            const Icon = open ? FolderOpenIcon : FolderIcon;
            return (
              <span className="flex items-center gap-2">
                <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                {label}
              </span>
            );
          }}
        />
      </TreeSelect>
    </Field>
  );
}
