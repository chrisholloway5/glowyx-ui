import { FontPairingPicker } from "glowyx-ui";

const font = (id: string, kind: "sans" | "serif") => ({
  id,
  family: id,
  class: kind,
  scripts: ["Latin"],
  weights: [400, 600],
});
const fonts = [font("Harbour", "serif"), font("Quay", "sans"), font("Rope", "sans")];
const pairing = (id: string, heading: string, body: string) => ({
  ...{ id, title: id, heading, body },
  mono: "Rope",
  suits: "notes",
});
const source = ({ family, weight }: { family: string; weight: number }) =>
  `/fonts/${family}-${weight}.woff2`;

export function Far() {
  return (
    <main style={{ padding: 16 }}>
      <div style={{ height: 2500 }}>Far above</div>
      <FontPairingPicker
        aria-label="Fonts"
        fonts={fonts}
        source={source}
        pairings={[pairing("Letter", "Harbour", "Quay")]}
      />
      <div style={{ height: 1000 }} />
    </main>
  );
}

export function Two() {
  return (
    <main style={{ padding: 16 }}>
      <FontPairingPicker
        aria-label="Fonts"
        name="fonts"
        defaultValue="Letter"
        fonts={fonts}
        source={source}
        pairings={[pairing("Letter", "Harbour", "Quay"), pairing("Plain", "Quay", "Quay")]}
      />
    </main>
  );
}
