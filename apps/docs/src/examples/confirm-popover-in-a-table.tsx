"use client";

import {
  ConfirmPopover,
  ConfirmPopoverContent,
  ConfirmPopoverTrigger,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { Trash2Icon } from "lucide-react";
import { useState } from "react";

const start = [
  { name: "Deploy", created: "3 Mar 2026", used: "Today" },
  { name: "Nightly backup", created: "18 May 2026", used: "Last night" },
  { name: "Old laptop", created: "7 Jan 2025", used: "11 months ago" },
  { name: "Statistics", created: "22 Sep 2026", used: "Never" },
];

export default function ConfirmPopoverInATable() {
  const [keys, setKeys] = useState(start);

  return (
    <Table aria-label="Access keys" className="w-full max-w-xl">
      <TableHeader>
        <TableRow>
          <TableHead>Key</TableHead>
          <TableHead>Created</TableHead>
          <TableHead>Last used</TableHead>
          <TableHead>
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {keys.map(({ name, created, used }) => (
          <TableRow key={name}>
            <TableCell className="font-medium">{name}</TableCell>
            <TableCell>{created}</TableCell>
            <TableCell>{used}</TableCell>
            <TableCell className="text-end">
              <ConfirmPopover
                onConfirm={() => setKeys((now) => now.filter((key) => key.name !== name))}
              >
                <ConfirmPopoverTrigger
                  render={
                    <IconButton size="sm" label={`Remove ${name}`}>
                      <Trash2Icon />
                    </IconButton>
                  }
                />
                <ConfirmPopoverContent
                  side="left"
                  variant="destructive"
                  title={`Remove “${name}”?`}
                  description="What still uses this key stops working."
                  action="Remove"
                />
              </ConfirmPopover>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
