import { SplitText } from "glowyx-ui";

const Gap = () => <div style={{ height: 1500 }} />;

/** Under way while the page hydrates. */
export function Top() {
  return (
    <main>
      <h1 style={{ fontSize: 60 }}>
        <SplitText duration={3}>Light that moves</SplitText>
      </h1>
      <p>Something below it</p>
    </main>
  );
}

export function Below() {
  return (
    <main>
      <p>The top of the page</p>
      <Gap />
      <h2>
        <SplitText data-testid="once">Seen for the first time</SplitText>
      </h2>
      <Gap />
      <h2>
        <SplitText replay data-testid="again">
          Seen every time
        </SplitText>
      </h2>
      <Gap />
      <section data-testid="panel" style={{ height: 200, overflow: "auto" }}>
        <div style={{ height: 600 }} />
        <SplitText data-testid="inside">Seen in a panel</SplitText>
        <div style={{ height: 100 }} />
      </section>
      <Gap />
    </main>
  );
}

export function Controls() {
  return (
    <main>
      <p>The top of the page</p>
      <Gap />
      <button type="button">Before the link</button>
      <a href="#story">
        <SplitText duration={3}>Read the story</SplitText>
      </a>
      <Gap />
      <button type="button">Before the button</button>
      <button type="button">
        <SplitText duration={3}>Start now</SplitText>
      </button>
      <Gap />
    </main>
  );
}
