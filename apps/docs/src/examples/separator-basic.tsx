import { Separator } from "glowyx-ui";

export default function SeparatorBasic() {
  return (
    <div className="w-full max-w-sm">
      <div className="flex flex-col gap-1">
        <h4 className="font-medium text-sm leading-none">Glowyx UI</h4>
        <p className="text-muted-foreground text-sm">Components you copy or install.</p>
      </div>
      <Separator className="my-4" />
      <div className="flex h-5 items-center gap-4 text-sm">
        <span>Docs</span>
        <Separator orientation="vertical" />
        <span>Components</span>
        <Separator orientation="vertical" />
        <span>GitHub</span>
      </div>
    </div>
  );
}
