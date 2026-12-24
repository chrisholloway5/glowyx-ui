import { Button, HoverSwap } from "glowyx-ui";

export default function HoverSwapMainButton() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="lg">
        <HoverSwap>Book a table</HoverSwap>
      </Button>
      <Button size="lg" variant="outline">
        <HoverSwap to="Say hello">Contact us</HoverSwap>
      </Button>
    </div>
  );
}
