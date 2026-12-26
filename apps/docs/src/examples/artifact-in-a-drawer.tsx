"use client";

import {
  Artifact,
  ArtifactActions,
  ArtifactCard,
  ArtifactContent,
  ArtifactCopy,
  ArtifactHeader,
  ArtifactTitle,
  Drawer,
  DrawerContent,
} from "glowyx-ui";
import { useState } from "react";

const list = ["Tent and pegs", "Two sleeping bags", "Stove, and gas for it", "Lamp", "Matches"];

export default function ArtifactInADrawer() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <ArtifactCard
        title="Packing list"
        kind="List"
        active={open}
        onClick={() => setOpen(true)}
        className="w-72"
      />
      <Drawer side="bottom" open={open} onOpenChange={setOpen}>
        <DrawerContent aria-label="Packing list" showCloseButton={false} className="p-0">
          <Artifact
            title="Packing list"
            kind="List"
            onClose={() => setOpen(false)}
            className="h-[70vh] border-0"
          >
            <ArtifactHeader>
              <ArtifactTitle />
              <ArtifactActions>
                <ArtifactCopy text={() => list.join("\n")} />
              </ArtifactActions>
            </ArtifactHeader>
            <ArtifactContent>
              <ul className="list-disc space-y-1 ps-5">
                {list.map((thing) => (
                  <li key={thing}>{thing}</li>
                ))}
              </ul>
            </ArtifactContent>
          </Artifact>
        </DrawerContent>
      </Drawer>
    </>
  );
}
