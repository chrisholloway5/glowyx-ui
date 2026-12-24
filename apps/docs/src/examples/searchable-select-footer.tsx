"use client";

import {
  Button,
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxFooter,
  ComboboxItem,
  ComboboxList,
  ComboboxSearch,
  ComboboxTrigger,
  Field,
  FieldLabel,
} from "glowyx-ui";
import { PlusIcon } from "lucide-react";
import { useState } from "react";

export default function SearchableSelectFooter() {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [folders, setFolders] = useState(["Contracts", "Invoices", "Letters", "Photos", "Recipes"]);
  const [folder, setFolder] = useState<string | null>("Invoices");

  const create = () => {
    const name = search.trim() || "Untitled folder";
    if (!folders.includes(name)) setFolders([...folders, name].sort());
    setFolder(name);
    setOpen(false);
  };

  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Save in</FieldLabel>
      <Combobox
        items={folders}
        value={folder}
        onValueChange={setFolder}
        open={open}
        onOpenChange={setOpen}
        onInputValueChange={setSearch}
      >
        <ComboboxTrigger placeholder="Choose a folder" />
        <ComboboxContent>
          <ComboboxSearch placeholder="Find or name a folder" />
          <ComboboxEmpty>No folder has this name.</ComboboxEmpty>
          <ComboboxList>
            {(name: string) => (
              <ComboboxItem key={name} value={name}>
                {name}
              </ComboboxItem>
            )}
          </ComboboxList>
          <ComboboxFooter>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start px-2"
              onClick={create}
            >
              <PlusIcon aria-hidden="true" />
              <span className="truncate">
                {search.trim() ? `New folder “${search.trim()}”` : "New folder"}
              </span>
            </Button>
          </ComboboxFooter>
        </ComboboxContent>
      </Combobox>
    </Field>
  );
}
