import { SamplePortrait } from "../../src/components/ui/sample-portraits.js";

const people = Array.from({ length: 12 }, (_, i) => i + 1);

/** Everybody, as an avatar, on a card and in a tall picture. */
export function Everybody() {
  return (
    <ul
      className="glowyx grid w-full gap-4"
      style={{ gridTemplateColumns: "repeat(auto-fit,minmax(15rem,1fr))" }}
    >
      {people.map((seed) => (
        <li key={seed} className="glowyx flex items-end gap-3">
          <SamplePortrait seed={seed} className="h-auto w-28 rounded-xl" />
          <SamplePortrait seed={seed} crop="half" className="h-auto w-20 rounded-lg" />
          <SamplePortrait seed={seed} crop="head" className="size-10 rounded-full" />
          <SamplePortrait seed={seed} crop="head" className="size-6 rounded-full" />
        </li>
      ))}
    </ul>
  );
}

/** Boxes of a caller's own, which are never the shape of the drawing. */
export function Boxes() {
  return (
    <div className="glowyx flex flex-wrap items-start gap-4">
      {(["head", "bust", "half"] as const).map((crop) => (
        <div key={crop} data-testid={crop} className="glowyx h-40 w-64">
          <SamplePortrait seed={4} crop={crop} label={crop} />
        </div>
      ))}
      <SamplePortrait seed={9} ground="none" className="h-40 w-auto rounded-xl bg-muted" />
    </div>
  );
}

export function Wireframe() {
  return (
    <div className="glowyx wireframe flex gap-4">
      <SamplePortrait seed={2} label="Ines Farrow" className="h-40 w-auto" />
      <SamplePortrait seed={2} crop="head" className="size-10 rounded-full" />
    </div>
  );
}
