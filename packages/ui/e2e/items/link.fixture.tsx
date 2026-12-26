// Links as a page without Tailwind has them: link.spec.ts looks where their lines break, how high they
// are and what they are called.
import { Link } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Page() {
  return (
    <main>
      <p data-testid="narrow" style={{ width: 200 }}>
        Read{" "}
        <Link href="https://example.org/guide" newTab>
          An introduction to accessibility
        </Link>{" "}
        first.
      </p>
      <p>
        <Link href="#terms">Terms</Link>
      </p>
      <Link href="#jobs" variant="quiet" standalone>
        FAQ
      </Link>
      <div data-testid="small" style={{ width: 160 }}>
        <Link href="#rules" standalone>
          Datenschutzgrundverordnung
        </Link>
      </div>
      <div data-testid="scroller" style={{ height: 60, overflow: "auto" }}>
        <p style={{ height: 300 }}>Above</p>
        <Link href="https://example.org" newTab>
          Below
        </Link>
      </div>
    </main>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Page />);
