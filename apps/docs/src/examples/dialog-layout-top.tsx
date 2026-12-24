"use client";

import {
  Button,
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandItemText,
  CommandList,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "glowyx-ui";
import { FileText, Search } from "lucide-react";
import { useState } from "react";

const documents = [
  "Budget for the new greenhouse",
  "Bulbs to plant in October",
  "Contract with the water company",
  "Letter to the neighbours",
  "Opening hours over the holidays",
  "Plan of the east garden",
  "Rota for the weekend",
  "Seed list, spring",
  "Seed list, summer",
  "Watering times",
];

export default function DialogLayoutTop() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" />}>
        <Search aria-hidden="true" />
        Find a document
      </DialogTrigger>
      <DialogContent position="top" showCloseButton={false} className="gap-0 overflow-hidden p-0">
        <DialogTitle className="sr-only">Find a document</DialogTitle>
        <Command items={documents} label="Documents" onItemClick={() => setOpen(false)}>
          <CommandInput placeholder="A word from its name" />
          <CommandList<string>>
            {() => (
              <CommandItem>
                <FileText aria-hidden="true" />
                <CommandItemText />
              </CommandItem>
            )}
          </CommandList>
          <CommandEmpty>{(query) => `No document is called “${query}”.`}</CommandEmpty>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
