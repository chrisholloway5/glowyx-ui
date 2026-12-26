import {
  Button,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  TiltCard,
} from "glowyx-ui";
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

/** Two small buttons close together, in the bottom right corner of a card that the test makes wider. */
export function Icons() {
  const [pressed, setPressed] = useState("");
  return (
    <main style={{ paddingTop: 1 }}>
      <TiltCard style={place}>
        <CardContent
          style={{ display: "flex", justifyContent: "flex-end", gap: 4, paddingTop: 170 }}
        >
          {["Edit", "Delete"].map((name) => (
            <button
              key={name}
              type="button"
              aria-label={name}
              style={{ width: 28, height: 28, padding: 0, border: 0 }}
              onClick={() => setPressed(name)}
            >
              {name[0]}
            </button>
          ))}
        </CardContent>
      </TiltCard>
      <output>{pressed}</output>
    </main>
  );
}

/** A card so big that the dialog it opens lies over it. */
export function Under() {
  return (
    <main style={{ padding: 40 }}>
      <TiltCard style={{ minHeight: 600 }}>
        <CardContent>
          <Dialog>
            <DialogTrigger>Compare</DialogTrigger>
            <DialogContent>
              <DialogTitle>Plans</DialogTitle>
              Two plans side by side.
            </DialogContent>
          </Dialog>
        </CardContent>
      </TiltCard>
    </main>
  );
}

export function Link() {
  return (
    <main style={{ padding: 60 }}>
      <TiltCard
        render={<a href="#team" />}
        className="focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
      >
        {words}
      </TiltCard>
    </main>
  );
}

export function Muted() {
  return (
    <main style={{ paddingTop: 1 }}>
      <TiltCard style={{ ...place, background: "var(--muted)" }}>{words}</TiltCard>
    </main>
  );
}

/** Muted, link and error text, on every line of the card. */
export function Inks() {
  return (
    <main style={{ paddingTop: 1 }}>
      <TiltCard style={place}>
        <CardContent>
          {["muted-foreground", "primary", "destructive"].map((ink) => (
            <p key={ink} data-ink="" style={{ color: `var(--${ink})`, margin: "0 0 8px" }}>
              Words long enough to fill all of the first line and to go on in the second one.
            </p>
          ))}
        </CardContent>
      </TiltCard>
    </main>
  );
}
