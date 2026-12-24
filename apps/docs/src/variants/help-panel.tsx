import { HelpPanel, HelpPanelProvider, type HelpTopic } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type helpPanel from "../content/items/help-panel.ts";

const topics: Record<string, HelpTopic> = {
  ready: {
    title: "Tax number",
    content: <p>Eleven digits, on the first page of every letter from the tax office.</p>,
    more: [{ label: "Ask for a lost one", href: "#lost" }],
  },
};

async function load(id: string): Promise<HelpTopic> {
  if (id === "error") throw new Error("503");
  return new Promise(() => {});
}

export default function HelpPanelVariant({ side, size, state }: CombinationOf<typeof helpPanel>) {
  return (
    <HelpPanelProvider topics={topics} load={load} defaultTopic={state}>
      <div className="flex min-h-64 w-120 max-w-full rounded-lg border border-border">
        <div className="min-w-0 flex-1" />
        <HelpPanel mode="beside" side={side} size={size} className="rounded-lg" />
      </div>
    </HelpPanelProvider>
  );
}
