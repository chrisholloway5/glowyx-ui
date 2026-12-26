// Code in lines of text, as a page without Tailwind has it, for inline-code.spec.ts.
import { Code, Heading, Text } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const path = "reports/2026/quarter-four/regional/summaries.csv";

function Page() {
  return (
    <main>
      <Text size="body" data-testid="body">
        Run <Code>npm run build</Code> now
      </Text>
      <Heading size="title-lg" data-testid="title">
        What <Code>base</Code> does
      </Heading>
      <p data-testid="fixed" style={{ fontSize: 16, lineHeight: "24px" }}>
        Run <Code>npm run build</Code> now
      </p>
      <p style={{ fontSize: 20 }}>
        <Code data-testid="in-text">max</Code>
      </p>
      <p style={{ fontSize: 20, fontFamily: "monospace" }}>
        <Code data-testid="in-mono">max</Code>
      </p>
      <p data-testid="path" style={{ width: 200, fontSize: 16 }}>
        <Code>{path}</Code>
      </p>
      <p data-testid="options" style={{ width: 200, fontSize: 16 }}>
        Then type <Code>npm install --save-dev -g</Code>
      </p>
      <p dir="rtl">
        <Code data-testid="rtl">--watch ./src</Code>
      </p>
    </main>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Page />);
