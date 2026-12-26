import { Button, ScrambleText } from "glowyx-ui";

export default function ScrambleTextButton() {
  return (
    <div className="flex flex-wrap justify-center gap-3">
      <Button size="lg">
        {/* The default colours would vanish on the button's own. */}
        <ScrambleText trigger="hover" colors={["var(--primary-foreground)"]}>
          Start a project
        </ScrambleText>
      </Button>
      <Button size="lg" variant="outline">
        <ScrambleText trigger="hover">See our work</ScrambleText>
      </Button>
    </div>
  );
}
