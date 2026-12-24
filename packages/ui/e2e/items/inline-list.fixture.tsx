// Names and facts in a line, in an app without Tailwind, for inline-list.spec.ts.
import { InlineList } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const facts = ["Four minutes", "Garden", "February", "Ana Silva", "Second edition", "Roses"];

function Page() {
  return (
    <main style={{ padding: "0 40px", fontSize: 16, background: "white" }}>
      <div data-testid="facts" style={{ width: 230 }}>
        <InlineList type="slash" items={facts} />
      </div>
      <p>
        By <InlineList items={facts} max={2} more="button" locale="en-GB" />.
      </p>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
