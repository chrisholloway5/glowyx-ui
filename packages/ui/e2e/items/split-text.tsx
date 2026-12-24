import { SplitText } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

export function Headline() {
  return (
    <main>
      <h1>
        <SplitText>Light that moves only while you can see it</SplitText>
      </h1>
    </main>
  );
}

/** Waits for ten seconds, so a test can take hold of each piece before it starts. */
export function Slow() {
  const [colors, setColors] = useState(["rgb(255, 0, 0)", "rgb(0, 0, 255)"]);
  return (
    <main style={{ fontSize: 40, color: "rgb(0, 128, 0)" }}>
      <button type="button" onClick={() => setColors(["rgb(255, 255, 0)"])}>
        Other colours
      </button>
      <p>
        <SplitText delay={10} colors={colors}>
          Light that moves
        </SplitText>
      </p>
      <p data-testid="after">Something below it</p>
    </main>
  );
}

export function Long() {
  return (
    <p>
      <SplitText>{"light ".repeat(60)}</SplitText>
    </p>
  );
}

const texts = {
  english: "Light that moves only while you can see it",
  kerned: "AVATAR To Yes state-of-the-art",
  accents: "Příliš žluťoučký kůň",
  hebrew: "אור שנע רק כשרואים אותו",
  arabic: "الضوء يتحرك عندما تراه",
  japanese: "光は見えるときだけ動く",
};

/** Each text as it is, by letter and by word. */
export function Beside() {
  return (
    <main style={{ fontSize: 30 }}>
      {Object.entries(texts).map(([name, text]) => (
        <section key={name}>
          <p data-text={name} data-as="plain">
            {text}
          </p>
          <p data-text={name} data-as="letter">
            <SplitText>{text}</SplitText>
          </p>
          <p data-text={name} data-as="word">
            <SplitText by="word">{text}</SplitText>
          </p>
        </section>
      ))}
    </main>
  );
}

const narrow: CSSProperties = { fontSize: 40, overflowWrap: "break-word" };

export function Narrow() {
  return (
    <main style={narrow}>
      <p>
        <SplitText>Donaudampfschifffahrtsgesellschaft</SplitText>
      </p>
      <a href="#story">
        <SplitText>Read the story</SplitText>
      </a>
    </main>
  );
}

export function Panel() {
  return (
    <div style={{ height: 100, overflow: "auto" }}>
      <div style={{ height: 2000 }} />
      <SplitText>Light that moves</SplitText>
    </div>
  );
}
