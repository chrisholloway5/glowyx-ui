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

/** One word whose light opens from the middle. */
export function Middle() {
  return (
    <p style={{ fontSize: 40 }}>
      <SplitText order="center" delay={10} stagger={0.1}>
        Light
      </SplitText>
    </p>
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
    <main style={{ fontSize: 30, textIndent: 40 }}>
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

/** The caller's own line, wherever it is put. `mine` stands for a class of the app's own Tailwind. */
export function Lines() {
  return (
    <main style={{ fontSize: 40 }}>
      <style>
        {"@layer base,utilities;@layer utilities{.mine{text-decoration-line:line-through}}"}
      </style>
      <p data-testid="class">
        <SplitText className="underline">Light that moves</SplitText>
      </p>
      <p data-testid="layered">
        <SplitText className="mine">Light that moves</SplitText>
      </p>
      <p data-testid="link">
        <SplitText render={<a href="#story" />}>Read the story</SplitText>
      </p>
      <p data-testid="deleted">
        <SplitText render={<del />}>Light that moves</SplitText>
      </p>
      <p data-testid="parent">
        <a href="#story" style={{ textDecoration: "underline wavy 3px rgb(255, 0, 0)" }}>
          <SplitText delay={10}>Read the story</SplitText>
        </a>
      </p>
    </main>
  );
}

/** An app that keeps its colours in `@layer base`, above a reset, and shows the effect later. */
export function Later() {
  const [shown, setShown] = useState(false);
  return (
    <main>
      <style>
        {
          "@layer reset{main{background:white}}@layer base{:root{--background:rgb(255,240,200)}main{background:rgb(200,0,0)}}"
        }
      </style>
      <button type="button" onClick={() => setShown(true)}>
        Show it
      </button>
      {shown && <SplitText className="underline">Light that moves</SplitText>}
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
