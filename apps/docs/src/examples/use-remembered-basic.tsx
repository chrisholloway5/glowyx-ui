"use client";

import { Toggle, ToggleGroup, useRemembered } from "glowyx-ui";

const views = ["list", "grid"] as const;
type View = (typeof views)[number];

const files = ["Lease.pdf", "Floor plan.png", "Inventory.xlsx", "Keys.txt"];

export default function UseRememberedBasic() {
  const { value: view, setValue: setView } = useRemembered<View>("example-files-view", {
    defaultValue: "list",
    parse: (raw) => views.find((each) => each === raw),
  });
  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-4">
      <ToggleGroup
        aria-label="View"
        value={[view]}
        onValueChange={([next]) => next && setView(next as View)}
      >
        <Toggle value="list">List</Toggle>
        <Toggle value="grid">Grid</Toggle>
      </ToggleGroup>
      <ul className={view === "grid" ? "grid w-full grid-cols-2 gap-2" : "grid w-full gap-2"}>
        {files.map((file) => (
          <li key={file} className="rounded-lg border border-border px-3 py-2 text-sm">
            {file}
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground text-sm">Reload the page: your choice is still there.</p>
    </div>
  );
}
