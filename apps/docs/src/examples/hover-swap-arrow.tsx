import { Button, HoverSwap } from "glowyx-ui";

export default function HoverSwapArrow() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button>
        <HoverSwap arrow>Read the guide</HoverSwap>
      </Button>
      <Button variant="secondary">
        <HoverSwap arrow>All recipes</HoverSwap>
      </Button>
    </div>
  );
}
