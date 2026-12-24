import { Button, HoverSwap } from "glowyx-ui";

export function Same() {
  return (
    <main style={{ padding: 40 }}>
      <Button>
        <HoverSwap duration={0.6}>Start free</HoverSwap>
      </Button>
      <Button>Start free</Button>
      <Button disabled>
        <HoverSwap>Out of use</HoverSwap>
      </Button>
    </main>
  );
}

export function Other() {
  return (
    <main style={{ padding: 40 }}>
      <Button>
        <HoverSwap to="A much longer second line">Go</HoverSwap>
      </Button>
      <Button>
        <HoverSwap arrow>Read on</HoverSwap>
      </Button>
    </main>
  );
}

export function Letters() {
  return (
    <main style={{ padding: 40, width: 200, fontSize: 40, lineHeight: 1.1 }}>
      <a href="/work">
        <HoverSwap by="letter">Chairs and long tables</HoverSwap>
      </a>
    </main>
  );
}

export function Tails() {
  return (
    <main style={{ padding: 40, fontSize: 60, lineHeight: 1 }}>
      <p style={{ margin: "0 0 40px" }}>gypjq</p>
      <p style={{ margin: "0 0 40px" }}>
        <HoverSwap>gypjq</HoverSwap>
      </p>
      <p style={{ margin: 0 }}>
        <HoverSwap by="letter">gypjq</HoverSwap>
      </p>
    </main>
  );
}
