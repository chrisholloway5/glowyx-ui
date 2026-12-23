import { GradientText } from "glowyx-ui";

// Mixing each colour with the text colour keeps it readable in light and dark mode.
const violet = "color-mix(in oklab, oklch(0.6 0.22 300) 70%, var(--foreground))";
const teal = "color-mix(in oklab, oklch(0.62 0.13 190) 70%, var(--foreground))";

export default function GradientTextCustom() {
  return (
    <p className="font-extrabold font-stretch-expanded text-4xl tracking-tight">
      <GradientText colors={[violet, teal]} duration={10}>
        Slow and calm
      </GradientText>
    </p>
  );
}
