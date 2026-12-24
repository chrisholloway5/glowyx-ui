import { ExpandingButton } from "glowyx-ui";
import { Pencil, Search, Trash2 } from "lucide-react";
import { useState } from "react";

export function Row() {
  const [pressed, setPressed] = useState("");
  return (
    <main style={{ padding: 40 }}>
      <div style={{ display: "flex", gap: 8 }}>
        <ExpandingButton icon={<Pencil />} label="Write" onClick={() => setPressed("Write")} />
        <ExpandingButton icon={<Search />} label="Search" variant="outline" />
        <ExpandingButton icon={<Trash2 />} label="Delete" expandOn="none" />
      </div>
      <output>{pressed}</output>
    </main>
  );
}

export function End() {
  return (
    <main style={{ padding: 40 }}>
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <ExpandingButton icon={<Pencil />} label="Write" side="start" />
      </div>
    </main>
  );
}

export function Reserved() {
  return (
    <main style={{ padding: 40 }}>
      <div style={{ display: "flex", gap: 8 }}>
        <ExpandingButton icon={<Pencil />} label="Rechtsschutzversicherung" reserve />
        <b>Next</b>
      </div>
    </main>
  );
}

export function Long() {
  return (
    <main style={{ padding: 16 }}>
      <ExpandingButton
        icon={<Pencil />}
        label="A label that goes on for much longer than anybody would ever want to read on a button"
        expanded
      />
    </main>
  );
}
