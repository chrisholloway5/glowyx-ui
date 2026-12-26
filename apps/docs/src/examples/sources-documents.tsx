"use client";

import {
  Dialog,
  DialogContent,
  DialogTitle,
  SourceItem,
  Sources,
  SourcesList,
  SourcesTrigger,
} from "glowyx-ui";
import { FileSpreadsheet, FileText } from "lucide-react";
import { useState } from "react";

const documents = [
  { title: "Lease 2026.pdf", host: "Page 4", icon: <FileText /> },
  { title: "Rent and costs.xlsx", host: "Sheet 2", icon: <FileSpreadsheet /> },
];

export default function SourcesDocuments() {
  const [shown, setShown] = useState("");
  const [open, setOpen] = useState(false);

  return (
    <>
      <Sources defaultOpen className="w-full max-w-sm">
        <SourcesTrigger />
        <SourcesList>
          {documents.map(({ title, host, icon }) => (
            <SourceItem
              key={title}
              {...{ title, host, icon }}
              render={
                <button
                  type="button"
                  onClick={() => {
                    setShown(title);
                    setOpen(true);
                  }}
                />
              }
            />
          ))}
        </SourcesList>
      </Sources>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>{shown}</DialogTitle>
          <p className="text-muted-foreground text-sm">Your document goes here.</p>
        </DialogContent>
      </Dialog>
    </>
  );
}
