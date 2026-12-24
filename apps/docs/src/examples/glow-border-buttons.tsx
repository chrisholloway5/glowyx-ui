import { Button, GlowBorder } from "glowyx-ui";

export default function GlowBorderButtons() {
  return (
    <div className="flex flex-wrap justify-center gap-6">
      {["Write", "Draw", "Record"].map((name) => (
        <Button key={name} variant="outline" size="lg" className="relative">
          {name}
          <GlowBorder motion="pointer" />
        </Button>
      ))}
    </div>
  );
}
