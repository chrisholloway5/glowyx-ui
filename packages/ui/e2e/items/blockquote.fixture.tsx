// Quotations as a page without Tailwind has them, for blockquote.spec.ts.
import { Blockquote, BlockquoteSource, BlockquoteText, InlineQuote } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Page() {
  return (
    <main style={{ width: 640 }}>
      <Blockquote data-testid="german">
        <BlockquoteText lang="de" quoteMarks>
          Es irrt der Mensch
        </BlockquoteText>
        <BlockquoteSource>Goethe</BlockquoteSource>
      </Blockquote>
      <Blockquote data-testid="long">
        <BlockquoteText quoteMarks>
          <p>One</p>
          <p>
            Two <InlineQuote>inner</InlineQuote>
          </p>
          <p>Three</p>
        </BlockquoteText>
      </Blockquote>
      <p data-testid="nested">
        <InlineQuote>
          They wrote <InlineQuote>winter</InlineQuote>
        </InlineQuote>
      </p>
      <Blockquote variant="marks" data-testid="wide">
        The door knows
      </Blockquote>
      <div style={{ width: 300 }}>
        <Blockquote variant="marks" data-testid="narrow">
          The door knows
        </Blockquote>
      </div>
    </main>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Page />);
