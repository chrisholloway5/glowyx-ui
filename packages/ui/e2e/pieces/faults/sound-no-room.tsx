/** What finds no room goes out of sight as a whole, and the name of the picture says it. */
export default function SoundNoRoom() {
  return (
    <div role="img" aria-label="12 of 80 parcels are on their way" className="w-8">
      <div className="flex h-6 flex-wrap overflow-hidden bg-foreground text-background leading-6">
        <span className="h-6 w-1" />
        <span className="whitespace-nowrap">12 parcels</span>
      </div>
    </div>
  );
}
