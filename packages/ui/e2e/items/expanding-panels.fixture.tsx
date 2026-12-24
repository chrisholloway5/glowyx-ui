import { ExpandingPanel, ExpandingPanelContent, ExpandingPanels } from "glowyx-ui";

const white = <div style={{ height: "100%", background: "white" }} />;
const draw = (count: number) =>
  Array.from({ length: count }, (_, i) => `Place ${i + 1}`).map((title) => (
    <ExpandingPanel key={title} value={title} title={title} background={white}>
      <ExpandingPanelContent>
        <p>
          A path of eleven miles along the water, with a hut half way and a bench at every bend of
          it.
        </p>
        <a href="/go" style={{ color: "inherit" }}>
          Go to {title}
        </a>
      </ExpandingPanelContent>
    </ExpandingPanel>
  ));

export function Row() {
  return (
    <main style={{ padding: 20 }}>
      <ExpandingPanels label="Places">{draw(5)}</ExpandingPanels>
    </main>
  );
}

export function Many() {
  return (
    <main style={{ width: 700 }}>
      <ExpandingPanels expandOn="press">{draw(14)}</ExpandingPanels>
    </main>
  );
}

export function Alone() {
  return <ExpandingPanels>{draw(1)}</ExpandingPanels>;
}

export function LongWord() {
  return (
    <ExpandingPanels>
      <ExpandingPanel value="a" title="Donaudampfschifffahrtsgesellschaft" />
    </ExpandingPanels>
  );
}
