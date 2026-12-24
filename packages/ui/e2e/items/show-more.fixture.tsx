// Folded texts and blocks, in an app without Tailwind, for show-more.spec.ts.
import { ShowMore } from "glowyx-ui";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

declare global {
  interface Window {
    /** Why something opened or folded, in order. */
    reasons: string[];
    /** What a server sends for a folded text. */
    fromServer: string;
  }
}
window.reasons = [];

const sentence = "The mill stands at the bend of the river, where the water is slow and deep. ";

window.fromServer = renderToString(<ShowMore>{sentence.repeat(20)}</ShowMore>);

function Page() {
  return (
    <main style={{ fontSize: 16, lineHeight: "24px" }}>
      <div style={{ height: 400 }} />
      <div data-testid="frame" style={{ width: 400 }}>
        <ShowMore data-testid="long" hiddenLabel="about the mill">
          {sentence.repeat(20)}
        </ShowMore>
        <ShowMore data-testid="short">{sentence.repeat(3)}</ShowMore>
        <ShowMore data-testid="paragraphs" lines={3}>
          <p style={{ margin: "0 0 12px" }}>{sentence}</p>
          <p style={{ margin: "0 0 12px" }}>{sentence.repeat(8)}</p>
        </ShowMore>
      </div>
      <ShowMore
        data-testid="links"
        height={120}
        onOpenChange={(_, { reason }) => window.reasons.push(reason)}
      >
        {Array.from({ length: 20 }, (_, index) => (
          <p key={sentence + String(index)} id={`place-${index}`} style={{ margin: 0 }}>
            <a href={`#way-${index}`} id={`way-${index}`}>
              Way number {index}.
            </a>
          </p>
        ))}
      </ShowMore>
      <div style={{ height: 2000 }} />
    </main>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Page />);
