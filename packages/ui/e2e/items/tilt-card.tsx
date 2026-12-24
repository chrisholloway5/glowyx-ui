import { Button, CardContent, CardDescription, CardHeader, CardTitle, TiltCard } from "glowyx-ui";
import { useState } from "react";

const place = { width: 340, margin: 60 } as const;

const words = (
  <>
    <CardHeader>
      <CardTitle>Team</CardTitle>
      <CardDescription>
        Everything in Solo, shared by up to ten people, with one bill and one place for every file.
      </CardDescription>
    </CardHeader>
    <CardContent>Ten people at most.</CardContent>
  </>
);

export function Plan() {
  return (
    <main style={{ padding: 24 }}>
      <TiltCard>{words}</TiltCard>
    </main>
  );
}

/** A card 60 px from the corner of a page that scrolls. */
export function Placed() {
  return (
    <main style={{ height: 3000, paddingTop: 1 }}>
      <TiltCard style={place}>{words}</TiltCard>
    </main>
  );
}

/** A button in the card's bottom right corner. */
export function Corner() {
  const [pressed, setPressed] = useState(0);
  return (
    <main style={{ paddingTop: 1 }}>
      <TiltCard style={place}>
        <CardContent style={{ display: "flex", justifyContent: "flex-end", paddingTop: 120 }}>
          <Button onClick={() => setPressed(pressed + 1)}>Choose</Button>
        </CardContent>
      </TiltCard>
      <output>{pressed}</output>
    </main>
  );
}

export function Link() {
  return (
    <main style={{ padding: 60 }}>
      <TiltCard
        render={<a href="#team" />}
        className="focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        {words}
      </TiltCard>
    </main>
  );
}

export function Muted() {
  return (
    <main style={{ padding: 24 }}>
      <TiltCard style={{ background: "var(--muted)" }}>{words}</TiltCard>
    </main>
  );
}
