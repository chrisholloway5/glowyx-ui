// Texts that are cut, as a page without Tailwind has them, for truncate.spec.ts.
import { Button, Link, Truncate } from "glowyx-ui";
import { createRoot } from "react-dom/client";

export const file = "minutes of the spring meeting, final-2.pdf";

function Page() {
  return (
    <main>
      <p>
        <button type="button">Before</button>
      </p>
      <div data-testid="middle" style={{ width: 160 }}>
        <Truncate at="middle" keepEnd="extension">
          {file}
        </Truncate>
      </div>
      <p data-testid="sentence" style={{ width: 700 }}>
        Open <Truncate at="middle">{file}</Truncate> or <Truncate at="start">/usr/share/</Truncate>{" "}
        now.
      </p>
      <div data-testid="start" style={{ width: 90 }}>
        <Truncate at="start">/usr/share/doc.</Truncate>
      </div>
      <div data-testid="fits" style={{ width: 400 }}>
        <Truncate>{file}</Truncate>
      </div>
      <p>
        <Button style={{ width: 160 }}>
          <Truncate at="middle">{file}</Truncate>
        </Button>
      </p>
      <p data-testid="link" style={{ width: 120 }}>
        <Link href="#file">
          <Truncate at="middle">{file}</Truncate>
        </Link>
      </p>
    </main>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Page />);
