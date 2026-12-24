import { Button, DotMap } from "glowyx-ui";

const cities = [
  { id: "mex", name: "Mexico City", longitude: -99.1, latitude: 19.4 },
  { id: "yul", name: "Montreal", longitude: -73.6, latitude: 45.5 },
  { id: "lis", name: "Lisbon", longitude: -9.1, latitude: 38.7 },
  { id: "cpt", name: "Cape Town", longitude: 18.4, latitude: -33.9 },
  { id: "del", name: "Delhi", longitude: 77.2, latitude: 28.6 },
  { id: "syd", name: "Sydney", longitude: 151.2, latitude: -33.9 },
];

const calls = [
  { from: "mex", to: "lis" },
  { from: "yul", to: "del" },
  { from: "lis", to: "cpt" },
  { from: "del", to: "syd" },
];

export default function DotMapBackdrop() {
  return (
    <section className="relative isolate flex min-h-96 w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-card p-6">
      <DotMap
        decorative
        points={cities}
        links={calls}
        density="fine"
        className="absolute top-1/2 left-1/2 -z-10 w-[56rem] max-w-none -translate-x-1/2 -translate-y-1/2 [mask-image:radial-gradient(closest-side,transparent_40%,black)]"
      />
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <h2 className="text-balance font-semibold text-3xl">Talk to anyone, anywhere</h2>
        <p className="text-pretty text-muted-foreground">
          Calls that sound like the same room, from a hundred cities and with no app to install.
        </p>
        <Button>Start a call</Button>
      </div>
    </section>
  );
}
