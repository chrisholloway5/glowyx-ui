"use client";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogHost,
  DialogTitle,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  openDialog,
} from "glowyx-ui";
import { MoreHorizontal } from "lucide-react";

const files = [
  { name: "budget.xlsx", size: "48 KB", changed: "3 March" },
  { name: "floor-plan.pdf", size: "2.1 MB", changed: "17 April" },
];

const showDetails = ({ name, size, changed }: (typeof files)[number]) =>
  openDialog(({ close: _, ...dialog }) => (
    <Dialog {...dialog}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="wrap-anywhere">{name}</DialogTitle>
          <DialogDescription>
            {size}, changed on {changed}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button />}>Done</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ));

export default function DialogHostFromAMenu() {
  return (
    <div className="w-full max-w-sm">
      <ul className="divide-y divide-border">
        {files.map((file) => (
          <li key={file.name} className="flex items-center justify-between gap-2 py-2">
            <span className="wrap-anywhere text-sm">{file.name}</span>
            <Menu>
              <MenuTrigger
                render={
                  <Button size="icon-sm" variant="ghost" aria-label={`Actions for ${file.name}`} />
                }
              >
                <MoreHorizontal aria-hidden="true" />
              </MenuTrigger>
              <MenuContent align="end">
                <MenuItem onClick={() => showDetails(file)}>Details</MenuItem>
                <MenuItem>Download</MenuItem>
              </MenuContent>
            </Menu>
          </li>
        ))}
      </ul>
      <DialogHost />
    </div>
  );
}
