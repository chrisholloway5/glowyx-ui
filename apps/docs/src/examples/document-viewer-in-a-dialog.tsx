"use client";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  type DocumentPicture,
  DocumentViewer,
} from "glowyx-ui";
import { useState } from "react";

/** Draws a page. Yours are files. */
function sheet(heading: string, lines: string[]): DocumentPicture {
  const texts = lines.map((line, i) => `<text x="60" y="${150 + i * 28}">${line}</text>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="620" height="800" font-family="sans-serif" font-size="16" fill="#27272a"><path fill="#fff" d="M0 0h620v800H0z"/><text x="60" y="100" font-size="26" font-weight="700">${heading}</text>${texts}</svg>`;
  return {
    src: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    width: 620,
    height: 800,
    text: [heading, ...lines].join("\n"),
  };
}

const contract = [
  sheet("Lease of a studio", [
    "1. The studio is the room on the second floor, 34 square metres.",
    "2. The lease begins on the first of March and has no end.",
    "3. The rent is 640 a month, with heating and water.",
  ]),
  sheet("Use and care", [
    "4. The room is for work. Nobody lives in it.",
    "5. Small repairs, up to 80 a year, are the tenant’s.",
    "6. Machines that are heard next door rest from eight in the evening.",
  ]),
  sheet("Ending the lease", [
    "7. Either side can end it with three months’ notice, in writing.",
    "8. The deposit is paid back within thirty days.",
  ]),
];

export default function DocumentViewerInADialog() {
  const [hasSeenAll, setHasSeenAll] = useState(false);
  const [signed, setSigned] = useState(false);

  return (
    <div className="flex flex-col items-center gap-3">
      <Dialog>
        <DialogTrigger render={<Button />}>
          {signed ? "Read the lease again" : "Read and sign the lease"}
        </DialogTrigger>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Lease of a studio</DialogTitle>
            <DialogDescription>You can sign once you have been on the last page.</DialogDescription>
          </DialogHeader>
          <DocumentViewer
            pages={contract}
            label="The lease"
            tools={["page", "zoom"]}
            onPageChange={(page) => {
              if (page === contract.length) setHasSeenAll(true);
            }}
            className="h-[50svh]"
          />
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Not now</DialogClose>
            <DialogClose render={<Button />} disabled={!hasSeenAll} onClick={() => setSigned(true)}>
              Sign
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <p role="status" className="text-muted-foreground text-sm">
        {signed ? "Signed. A copy is on its way to you." : ""}
      </p>
    </div>
  );
}
