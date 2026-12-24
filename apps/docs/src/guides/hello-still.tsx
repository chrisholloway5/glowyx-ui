import { Aurora, Button, GradientText } from "glowyx-ui";

export function HelloStill() {
  return (
    <div className="relative isolate grid min-h-72 place-content-center justify-items-center gap-6 p-6">
      <Aurora paused />
      <p className="text-center font-bold text-4xl tracking-tight">
        It <GradientText paused>glows</GradientText>
      </p>
      <Button>Carry on</Button>
    </div>
  );
}
