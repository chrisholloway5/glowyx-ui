import { ChevronToggleIcon, Collapsible, CollapsibleContent, CollapsibleTrigger } from "glowyx-ui";
import type { ReactNode } from "react";

function Folder({ name, children }: { name: string; children: ReactNode }) {
  return (
    <li>
      <Collapsible defaultOpen={name === "Recipes"}>
        <CollapsibleTrigger className="flex w-full cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-start hover:bg-muted">
          <ChevronToggleIcon motion="quarter" size="sm" className="text-muted-foreground" />
          {name}
        </CollapsibleTrigger>
        <CollapsibleContent>
          <ul className="ps-4">{children}</ul>
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}

function File({ name }: { name: string }) {
  // As far in as a folder's name: its padding, its chevron and the gap.
  return <li className="py-1.5 ps-7.5 pe-2">{name}</li>;
}

export default function ChevronToggleIconTree() {
  return (
    <ul className="w-full max-w-xs text-sm">
      <Folder name="Recipes">
        <Folder name="Bread">
          <File name="Rye bread" />
          <File name="Flat bread" />
        </Folder>
        <Folder name="Soup">
          <File name="Leek and potato" />
        </Folder>
        <File name="Shopping list" />
      </Folder>
    </ul>
  );
}
