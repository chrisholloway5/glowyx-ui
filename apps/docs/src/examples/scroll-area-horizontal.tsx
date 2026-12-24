import { ScrollArea } from "glowyx-ui";

const tiles = Array.from({ length: 12 }, (_, index) => `Photo ${index + 1}`);

export default function ScrollAreaHorizontal() {
  return (
    <ScrollArea aria-label="Photos" className="w-full max-w-md rounded-md border border-border">
      <div className="flex gap-4 p-4">
        {tiles.map((tile) => (
          <div
            key={tile}
            className="flex h-24 w-36 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground text-sm"
          >
            {tile}
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
