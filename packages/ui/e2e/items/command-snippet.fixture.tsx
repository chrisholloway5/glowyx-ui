import { CommandSnippet } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ width: 288, display: "grid", gap: 16 }}>
    <CommandSnippet id="sm" size="sm" command="npm ci" />
    <CommandSnippet id="md" command="npm ci" />
    <CommandSnippet id="lg" size="lg" command="npm ci" />
    <CommandSnippet id="long" command={`npm install ${"garden-tools ".repeat(12)}`} />
    <CommandSnippet
      id="tabs"
      commands={{ short: "npm ci", long: ["npm ci", "npm test", "npm start"] }}
    />
  </div>,
);
