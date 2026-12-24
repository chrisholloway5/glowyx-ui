// The same text with marks and without, for search-highlight.spec.ts.
import { SearchHighlight } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const text = "Effective offices in Paris keep their coffee where the staff can find it";

function Page() {
  return (
    <main>
      <p>
        <SearchHighlight data-testid="plain">{text}</SearchHighlight>
      </p>
      <p>
        <SearchHighlight data-testid="marked" query="paris fi coff the">
          {text}
        </SearchHighlight>
      </p>
      <p style={{ color: "gray" }}>
        <SearchHighlight data-testid="underlined" query="paris" variant="underline">
          {text}
        </SearchHighlight>
      </p>
    </main>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Page />);
