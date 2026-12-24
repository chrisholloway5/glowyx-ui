import { BlurText } from "glowyx-ui";

export function Line() {
  return (
    <main style={{ padding: 16 }}>
      <h1 style={{ fontSize: 40 }}>
        <BlurText>Every word arrives soft, then finds its edge</BlurText>
      </h1>
      <p>The line below it is plain text, and never moves.</p>
    </main>
  );
}

/** Nothing has started when a test takes hold of the clocks. */
export function Slow() {
  return (
    <main style={{ color: "rgb(0, 128, 0)", fontSize: 40, padding: 16 }}>
      <p>
        <BlurText delay={10} colors={["rgb(255, 0, 0)", "rgb(0, 0, 255)"]}>
          Every word
        </BlurText>
      </p>
      <p>
        <BlurText delay={10} stagger={0}>
          All of it at once
        </BlurText>
      </p>
      <p>
        <BlurText delay={10} softness={0}>
          Sharp
        </BlurText>
      </p>
    </main>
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

/** Each text as it is, and as Blur Text draws it. */
export function Beside() {
  return (
    <main style={{ fontSize: 30 }}>
      {Object.entries(texts).map(([name, text]) => (
        <div key={name}>
          <p data-text={name} data-as="plain">
            {text}
          </p>
          <p data-text={name} data-as="blur">
            <BlurText>{text}</BlurText>
          </p>
        </div>
      ))}
    </main>
  );
}

export function Below() {
  return (
    <main>
      <p>Scroll down</p>
      <div style={{ height: 1500 }} />
      <h2>
        <BlurText>Seen once</BlurText>
      </h2>
      <div style={{ height: 1500 }} />
    </main>
  );
}
