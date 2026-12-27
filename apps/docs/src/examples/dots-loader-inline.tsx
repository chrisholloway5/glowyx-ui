import { DotsLoader } from "glowyx-ui";

export default function DotsLoaderInline() {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <p className="font-semibold text-2xl">
        Setting up your workspace
        <DotsLoader inline variant="slide" />
      </p>
      <p className="text-muted-foreground">
        Copying 24 files
        <DotsLoader inline />
      </p>
    </div>
  );
}
