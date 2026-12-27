import { AdjacencyMatrix } from "glowyx-ui";

const imports = [
  { source: "editor", target: "toolbar" },
  { source: "toolbar", target: "editor" },
  { source: "editor", target: "text" },
  { source: "editor", target: "history" },
  { source: "history", target: "store" },
  { source: "toolbar", target: "icons" },
  { source: "toolbar", target: "menu" },
  { source: "menu", target: "icons" },
  { source: "menu", target: "keys" },
  { source: "keys", target: "menu" },
  { source: "text", target: "fonts" },
  { source: "fonts", target: "store" },
  { source: "store", target: "store" },
];

export default function AdjacencyMatrixCycles() {
  return (
    <AdjacencyMatrix
      links={imports}
      showCycles
      label="Modules that need each other"
      directionLabel="A row imports its columns"
      linkLabel="{from} imports {to}"
      noLinkLabel="{from} doesn't import {to}"
      cyclesLabel="Import each other"
      locale="en-US"
      className="w-full max-w-md"
    />
  );
}
