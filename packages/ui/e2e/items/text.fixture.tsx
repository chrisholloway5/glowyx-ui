// Text as a page without Tailwind has it, for text.spec.ts.
import { Text } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Page() {
  return (
    <main style={{ width: 800 }}>
      <p>
        <Text render={<span />} isolate data-testid="name">
          {"\u05e0\u05d5\u05e2\u05d4 \u05dc\u05d5\u05d9"}
        </Text>{" "}
        <span data-testid="count">3</span> files
      </p>
      <Text size="body" measure={20} align="center" data-testid="middle">
        The library is open on Sundays again, from noon until the last reader has gone home.
      </Text>
      <div style={{ font: "italic 700 21px/30px Georgia, serif", color: "rgb(1, 2, 3)" }}>
        <Text data-testid="plain">Like the text around it</Text>
      </div>
    </main>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Page />);
