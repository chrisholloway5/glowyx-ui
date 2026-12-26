import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  SizeGuide,
  SizeGuideFinder,
  SizeGuideTable,
  SizeGuideUnits,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const measures = [
  { id: "chest", label: "Chest" },
  { id: "waist", label: "Waist" },
  { id: "hips", label: "Hips" },
  { id: "sleeve", label: "Sleeve length" },
];

const sizes = Array.from({ length: 12 }, (_, index) => {
  const from = 80 + index * 4;
  return {
    id: `s${index + 1}`,
    labels: { Size: `S${index + 1}` },
    measures: {
      chest: [from, from + 3] as const,
      waist: [from - 12, from - 9] as const,
      hips: [from + 6, from + 9] as const,
      sleeve: 60 + index,
    },
  };
});

function Chosen() {
  const [size, setSize] = useState<string | null>(null);
  const [sent, setSent] = useState(0);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSent((last) => last + 1);
      }}
    >
      <SizeGuide
        locale="en-IE"
        sizes={sizes.slice(0, 4)}
        measures={measures.slice(0, 2)}
        value={size}
        onValueChange={setSize}
      >
        <SizeGuideUnits />
        <SizeGuideFinder />
        <SizeGuideTable narrow="list" />
      </SizeGuide>
      <output id="chosen-value">{`${size} ${sent}`}</output>
    </form>
  );
}

/** One word of forty wide letters, for a narrow place. */
const wide = "W".repeat(40);

function Long({ id, dir }: { id: string; dir: "ltr" | "rtl" }) {
  return (
    <section id={id} dir={dir} style={{ width: 220 }}>
      <SizeGuide
        locale="en-IE"
        measures={[{ id: "chest", label: wide }]}
        sizes={[
          { id: "a", labels: { Size: wide }, measures: { chest: [88, 95] } },
          { id: "b", labels: { Size: "قميص كبير" }, measures: { chest: [96, 103] } },
        ]}
        defaultValue="a"
        onValueChange={() => {}}
        available={["a"]}
      >
        <SizeGuideUnits />
        <SizeGuideFinder />
        <SizeGuideTable narrow="list" />
      </SizeGuide>
    </section>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ display: "grid", gap: 32, justifyItems: "start" }}>
    <section id="tall" style={{ width: 280 }}>
      <SizeGuide locale="en-IE" sizes={sizes} measures={measures}>
        <SizeGuideTable maxHeight="12rem" />
      </SizeGuide>
    </section>
    <section id="chosen" style={{ width: "min(100%, 30rem)" }}>
      <Chosen />
    </section>
    <section id="dialog">
      <Dialog>
        <DialogTrigger render={<Button />}>Size guide</DialogTrigger>
        <DialogContent>
          <DialogTitle>Trousers</DialogTitle>
          <SizeGuide locale="en-IE" sizes={sizes} measures={measures} />
        </DialogContent>
      </Dialog>
    </section>
    <section id="named" style={{ width: 280 }}>
      <SizeGuide
        locale="en-IE"
        measures={[{ id: "foot", label: "Length of the foot without a sock" }]}
        sizes={[{ id: "36", labels: { EU: "36", UK: "3½", US: "5½" }, measures: { foot: 23 } }]}
      >
        <SizeGuideTable />
      </SizeGuide>
    </section>
    <Long id="long" dir="ltr" />
    <Long id="long-rtl" dir="rtl" />
  </div>,
);
