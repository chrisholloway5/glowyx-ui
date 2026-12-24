import { HelpLink, HelpPanel, HelpPanelProvider, type HelpTopic, Input } from "glowyx-ui";

const topics: Record<string, HelpTopic> = {
  tax: {
    title: "Tax number",
    content: (
      <>
        {Array.from({ length: 30 }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the lines never move
          <p key={i}>Eleven digits, on every letter from the tax office.</p>
        ))}
        <HelpLink topic="vat">About VAT</HelpLink>
      </>
    ),
  },
  vat: { title: "VAT", content: <p>It is added to the price.</p> },
};

/** A page with a panel in its row, whose mode the width decides. */
export function Page() {
  return (
    <HelpPanelProvider topics={topics}>
      <div style={{ display: "flex", minHeight: 600 }}>
        <main style={{ flex: 1, minWidth: 0 }}>
          <Input aria-label="Number" />
          <HelpLink topic="tax" />
        </main>
        <HelpPanel />
      </div>
    </HelpPanelProvider>
  );
}
