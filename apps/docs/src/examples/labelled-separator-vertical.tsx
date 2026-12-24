import { Button, Separator, SeparatorLabel } from "glowyx-ui";

export default function LabelledSeparatorVertical() {
  return (
    <div className="flex w-full max-w-lg gap-4 text-sm">
      <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
        <p className="font-medium">Start with a template</p>
        <p className="text-muted-foreground">Twelve layouts with sample text to replace.</p>
        <Button size="sm">Browse</Button>
      </div>
      <Separator orientation="vertical">
        <SeparatorLabel>or</SeparatorLabel>
      </Separator>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
        <p className="font-medium">Start from nothing</p>
        <p className="text-muted-foreground">An empty page and every block at hand.</p>
        <Button size="sm" variant="outline">
          Create
        </Button>
      </div>
    </div>
  );
}
