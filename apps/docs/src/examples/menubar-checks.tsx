"use client";

import {
  Menubar,
  MenubarMenu,
  MenubarTrigger,
  MenuCheckboxItem,
  MenuContent,
  MenuGroupLabel,
  MenuRadioGroup,
  MenuRadioItem,
} from "glowyx-ui";
import { useState } from "react";

const scales = ["Whole page", "Page width", "100%"];

export default function MenubarChecks() {
  const [ruler, setRuler] = useState(true);
  const [comments, setComments] = useState(false);
  const [scale, setScale] = useState("Page width");
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <Menubar label="Map" size="sm">
        <MenubarMenu>
          <MenubarTrigger>View</MenubarTrigger>
          <MenuContent>
            <MenuCheckboxItem checked={ruler} onCheckedChange={setRuler}>
              Ruler
            </MenuCheckboxItem>
            <MenuCheckboxItem checked={comments} onCheckedChange={setComments}>
              Comments
            </MenuCheckboxItem>
          </MenuContent>
        </MenubarMenu>
        <MenubarMenu>
          <MenubarTrigger>Zoom</MenubarTrigger>
          <MenuContent>
            <MenuRadioGroup value={scale} onValueChange={setScale}>
              <MenuGroupLabel>Fit to</MenuGroupLabel>
              {scales.map((each) => (
                <MenuRadioItem key={each} value={each}>
                  {each}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </MenubarMenu>
      </Menubar>
      <p className="px-3 text-muted-foreground text-sm">
        Ruler {ruler ? "on" : "off"}, comments {comments ? "on" : "off"}, fit to{" "}
        {scale.toLowerCase()}
      </p>
    </div>
  );
}
