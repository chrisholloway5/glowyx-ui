"use client";

import { Tooltip, TooltipContent, TooltipTrigger, useIsCut } from "glowyx-ui";

const files = [
  "Budget.xlsx",
  "Minutes of the spring meeting, corrected after the call with the auditors.docx",
  "Floor plan.pdf",
  "Photographs of the new workshop, second floor, before the windows went in.zip",
];

function FileName({ name }: { name: string }) {
  const { ref, cut } = useIsCut({ axis: "inline" });
  return (
    <Tooltip disabled={!cut}>
      <TooltipTrigger
        ref={ref}
        className="block w-full truncate rounded-md px-3 py-2 text-start text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
      >
        {name}
      </TooltipTrigger>
      <TooltipContent>{name}</TooltipContent>
    </Tooltip>
  );
}

export default function UseIsCutFileNames() {
  return (
    <ul className="w-full max-w-xs rounded-lg border border-border p-1">
      {files.map((name) => (
        <li key={name}>
          <FileName name={name} />
        </li>
      ))}
    </ul>
  );
}
