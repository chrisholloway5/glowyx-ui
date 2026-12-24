// Figures in places whose width is what matters: jsdom has no layout and no container queries.
import { Figure, FigureCaption, FigureCredit } from "glowyx-ui";
import { createRoot } from "react-dom/client";

/** White, the hardest ground for white words. */
function White({ height }: { height: number }) {
  return <div data-testid="picture" style={{ height, background: "#fff" }} />;
}

const words = "The harbour at noon, seen from the end of the pier.";

function Places() {
  return (
    <>
      <div style={{ width: 640 }} data-testid="wide-beside">
        <Figure caption="beside">
          <White height={200} />
          <FigureCaption>{words}</FigureCaption>
        </Figure>
      </div>
      <div style={{ width: 400 }} data-testid="narrow-beside">
        <Figure caption="beside">
          <White height={200} />
          <FigureCaption>{words}</FigureCaption>
        </Figure>
      </div>
      <div style={{ width: 640 }} data-testid="wide-overlay">
        <Figure caption="overlay">
          <White height={300} />
          <FigureCaption>
            {words}
            <FigureCredit>Photo: Ida Holm</FigureCredit>
          </FigureCaption>
        </Figure>
      </div>
      <div style={{ width: 400 }} data-testid="narrow-overlay">
        <Figure caption="overlay">
          <White height={200} />
          <FigureCaption>{words}</FigureCaption>
        </Figure>
      </div>
      <div style={{ width: 640 }} data-testid="long-overlay">
        <Figure caption="overlay">
          <White height={300} />
          <FigureCaption>{`${words} `.repeat(6)}</FigureCaption>
        </Figure>
      </div>
      <div style={{ width: 480 }} data-testid="flat-overlay">
        <Figure caption="overlay">
          <White height={206} />
          <FigureCaption>
            {`${words} ${words}`.slice(0, 120)}
            <FigureCredit>Photo: Ida Holm</FigureCredit>
          </FigureCaption>
        </Figure>
      </div>
      <div style={{ containerType: "inline-size" }} data-testid="page">
        <div
          style={
            {
              width: "50%",
              marginInline: "auto",
              "--glowyx-figure-full": "100cqw",
              "--glowyx-figure-wide": "75cqw",
            } as object
          }
        >
          <Figure width="full" data-testid="full">
            <White height={100} />
          </Figure>
          <Figure width="wide" data-testid="wide">
            <White height={100} />
          </Figure>
        </div>
        <Figure width="full" data-testid="unset">
          <White height={3000} />
        </Figure>
      </div>
    </>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Places />);
