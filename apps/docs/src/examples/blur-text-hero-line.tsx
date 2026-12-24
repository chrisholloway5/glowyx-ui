import { BlurText } from "glowyx-ui";

export default function BlurTextHeroLine() {
  return (
    <div className="flex max-w-xl flex-col gap-4 text-center">
      <h2 className="font-extrabold font-stretch-expanded text-4xl tracking-tight">
        <BlurText>Every word arrives soft, then finds its edge</BlurText>
      </h2>
      <p className="text-lg text-muted-foreground">
        The line below it is plain text, and never moves.
      </p>
    </div>
  );
}
