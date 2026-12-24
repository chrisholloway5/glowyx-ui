// Texts with notes in the margin, for sidenote.spec.ts.
import { Sidenote, SidenoteArea, type SidenoteAreaProps } from "glowyx-ui";

const text =
  "The list of twenty loaves became a list of five, and it took a spreadsheet to believe it. ";
const long = "Flour is ordered once a week instead of every day, and the shed is half empty. ";

function Text({ side, width }: Pick<SidenoteAreaProps, "side"> & { width?: number }) {
  return (
    <div style={{ width }}>
      <SidenoteArea side={side} data-testid="area">
        <p>
          We bake less{" "}
          <span data-testid="word">
            now
            <Sidenote>{long.repeat(4)}</Sidenote>
          </span>
          , and nobody
          <Sidenote>Two people did, in June.</Sidenote> goes home without bread. {text}
        </p>
        <p data-testid="second">
          {text}
          <Sidenote>The third.</Sidenote>
          {text}
        </p>
      </SidenoteArea>
      <p data-testid="after">After the text.</p>
    </div>
  );
}

export const End = () => <Text side="end" />;
export const Start = () => <Text side="start" />;
export const Alternate = () => <Text side="alternate" />;
/** One pixel too narrow for a margin, in a wide window. */
export const Tight = () => <Text width={671} />;
export const Enough = () => <Text width={672} />;

/** In a box that is as wide as what is in it, which a container by itself makes nothing. */
export function Shrunk() {
  return (
    <div style={{ display: "flex", justifyContent: "center" }}>
      <div>
        <SidenoteArea data-testid="area">
          <p>
            {text}
            <Sidenote defaultOpen>Two people did, in June.</Sidenote>
          </p>
        </SidenoteArea>
      </div>
    </div>
  );
}

/** The same words with and without a note, in every width a word can break at. */
export function Lines() {
  return (
    <SidenoteArea style={{ lineHeight: 1.5 }}>
      <p data-testid="plain">Nobody goes home without bread, she says.</p>
      <p data-testid="marked">
        Nobody goes home
        <Sidenote>Two people did, in June.</Sidenote> without bread, she says.
      </p>
      {Array.from({ length: 24 }, (_, i) => 60 + i * 4).map((width) => (
        <p key={width} data-testid="breaks" style={{ width }}>
          Nobody goes <span>home</span>
          <Sidenote mark={width % 8 ? "none" : "number"}>In June.</Sidenote> without bread.
        </p>
      ))}
    </SidenoteArea>
  );
}
