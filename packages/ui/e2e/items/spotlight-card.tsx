import { Button, CardContent, CardHeader, CardTitle, SpotlightCard } from "glowyx-ui";
import { useState } from "react";

const row = { display: "flex", gap: 24, padding: 60, height: 3000, alignItems: "flex-start" };

const words = (
  <>
    <CardHeader>
      <CardTitle>Fast</CardTitle>
    </CardHeader>
    <CardContent>
      Pages arrive ready to read, and each one weighs less than a photograph.
    </CardContent>
  </>
);

export function Feature() {
  return (
    <main style={{ padding: 24 }}>
      <SpotlightCard>{words}</SpotlightCard>
    </main>
  );
}

/** Two cards 24 px apart on a page that scrolls, each with something to press or fill in. */
export function Row() {
  const [pressed, setPressed] = useState(0);
  return (
    <main style={row}>
      <SpotlightCard style={{ width: 320 }}>
        {words}
        <CardContent>
          <Button onClick={() => setPressed(pressed + 1)}>Try it ({pressed})</Button>
        </CardContent>
      </SpotlightCard>
      <SpotlightCard style={{ width: 320 }}>
        {words}
        <CardContent>
          <input aria-label="Email" style={{ width: 120 }} />
        </CardContent>
      </SpotlightCard>
    </main>
  );
}

export function Link() {
  return (
    <main style={{ padding: 60 }}>
      <SpotlightCard style={{ width: 320 }} render={<a href="#fast" />}>
        {words}
      </SpotlightCard>
    </main>
  );
}

export function Muted() {
  return (
    <main style={{ padding: 24 }}>
      <SpotlightCard style={{ background: "var(--muted)" }}>{words}</SpotlightCard>
    </main>
  );
}
