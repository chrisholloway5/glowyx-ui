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
