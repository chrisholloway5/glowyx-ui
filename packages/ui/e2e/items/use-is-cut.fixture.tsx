// Texts that fit their box to a hair, or don't: use-is-cut.spec.ts changes the boxes and the letters.
import { useIsCut } from "glowyx-ui";
import type { CSSProperties } from "react";
import { createRoot } from "react-dom/client";

const oneLine: CSSProperties = {
  width: 400,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
};
const twoLines: CSSProperties = {
  width: 300,
  lineHeight: 1.1,
  overflow: "hidden",
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 2,
};

function Text({ id, style, children }: { id: string; style: CSSProperties; children: string }) {
  const { ref, cut } = useIsCut();
  return (
    <p ref={ref} data-testid={id} data-cut={cut} style={style}>
      {children}
    </p>
  );
}

function Page() {
  return (
    <main>
      <Text id="line" style={oneLine}>
        Minutes of the spring meeting
      </Text>
      <Text id="lines" style={twoLines}>
        My jumping quota: every glyph in this text hangs below its line.
      </Text>
      <div id="closed" style={{ display: "none" }}>
        <Text id="hidden" style={{ ...oneLine, width: 60 }}>
          Minutes of the spring meeting
        </Text>
      </div>
    </main>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Page />);
