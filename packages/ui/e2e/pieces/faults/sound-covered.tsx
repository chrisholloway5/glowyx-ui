/**
 * Nothing here is lost in forced colours: a dot lies under a mark that covers its last edge there, and the
 * line around a row that scrolls takes the room of its last word.
 */
export default function SoundCovered() {
  return (
    <div className="flex flex-col items-start gap-4 p-4">
      <div className="relative size-3" role="img" aria-label="The second of two">
        <span className="absolute inset-0 rounded-full bg-muted-foreground forced-colors:bg-[CanvasText]" />
        <span className="absolute inset-x-0 top-0 h-[calc(100%-1px)] rounded-full bg-primary forced-colors:h-full forced-colors:bg-[Highlight]" />
      </div>
      <div className="flex w-40 overflow-x-auto bg-muted [scrollbar-width:none] forced-colors:border forced-colors:px-2">
        <span className="w-36 shrink-0">Unread</span>
        <span className="w-4 shrink-0">7</span>
      </div>
    </div>
  );
}
