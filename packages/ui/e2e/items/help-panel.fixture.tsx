import {
  HelpLink,
  HelpPanel,
  HelpPanelProvider,
  type HelpTopic,
  Input,
  useHelpPanel,
} from "glowyx-ui";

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
  forms: {
    title: "Forms",
    content: (
      <>
        <p>Send these.</p>
        <h3>By post</h3>
        <p>Both of them.</p>
        <ul>
          <li>The form</li>
          <li>Its copy</li>
        </ul>
      </>
    ),
  },
};

function Search() {
  const { open } = useHelpPanel();
  return <Input aria-label="Search" onValueChange={() => open("vat", { focus: false })} />;
}

/** A drawer that opens by itself while somebody types. */
export function ByItself() {
  return (
    <HelpPanelProvider topics={topics}>
      <Search />
      <HelpPanel mode="over" />
    </HelpPanelProvider>
  );
}

/** Text of every sort, as an app writes it. */
export function Text() {
  return (
    <HelpPanelProvider topics={topics} defaultTopic="forms">
      <HelpPanel />
    </HelpPanelProvider>
  );
}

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
