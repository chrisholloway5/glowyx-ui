// Pull quotes as a page without Tailwind has them, for pull-quote.spec.ts.
import { PullQuote } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const text =
  "The list of twenty loaves became a list of five, and it took a spreadsheet to believe it. ";

function Column({ id, width, dir }: { id: string; width: number; dir?: "rtl" }) {
  return (
    <article data-testid={id} dir={dir} style={{ width, display: "flow-root" }}>
      <p style={{ margin: 0 }}>First. {text.repeat(2)}</p>
      <PullQuote side="end">We bake less now.</PullQuote>
      <PullQuote side="start">Nobody goes home without bread.</PullQuote>
      <p data-testid={`${id}-text`} style={{ margin: 0 }}>
        {text.repeat(12)}Last.
      </p>
    </article>
  );
}

function Page() {
  return (
    <main>
      <Column id="roomy" width={700} />
      <Column id="narrow" width={600} />
      <Column id="rtl" width={700} dir="rtl" />
      <div style={{ width: 640, containerType: "inline-size" }}>
        <div data-testid="middle" style={{ width: 400, margin: "0 auto" }}>
          <PullQuote side="wide">Down to the sea.</PullQuote>
        </div>
        <div data-testid="tight" style={{ width: 620, margin: "0 auto" }}>
          <PullQuote side="wide">Down to the sea.</PullQuote>
        </div>
      </div>
      <PullQuote data-testid="link">
        About <a href="#bread">our bread</a>
      </PullQuote>
      <button type="button">After</button>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
