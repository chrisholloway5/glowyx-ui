"use client";

import { Button, Checkbox, EnterExit, Label } from "glowyx-ui";
import { useState } from "react";

const files = ["Lease.pdf", "Floor plan.png", "Keys.txt"];

export default function EnterExitBar() {
  const [chosen, setChosen] = useState<string[]>(["Lease.pdf"]);
  const toggle = (file: string, on: boolean) =>
    setChosen(on ? [...chosen, file] : chosen.filter((each) => each !== file));

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <ul className="flex flex-col gap-3">
        {files.map((file) => (
          <li key={file}>
            <Label>
              <Checkbox
                checked={chosen.includes(file)}
                onCheckedChange={(on) => toggle(file, on)}
              />
              {file}
            </Label>
          </li>
        ))}
      </ul>
      <div className="min-h-14">
        <EnterExit
          show={chosen.length > 0}
          className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-2 ps-4 text-sm"
        >
          {chosen.length} chosen
          <Button size="sm" variant="outline" onClick={() => setChosen([])}>
            Clear
          </Button>
        </EnterExit>
      </div>
    </div>
  );
}
