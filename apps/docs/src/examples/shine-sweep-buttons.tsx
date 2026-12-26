import { Button, ShineSweep } from "glowyx-ui";

export default function ShineSweepButtons() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <Button size="lg" className="relative">
        Book a table
        <ShineSweep />
      </Button>
      <Button size="lg" variant="outline" className="relative">
        See the menu
        <ShineSweep intensity={0.5} />
      </Button>
    </div>
  );
}
