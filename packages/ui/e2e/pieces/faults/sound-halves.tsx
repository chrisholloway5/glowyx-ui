/** A number on two halves, of which one could fold down. Each cuts it off, and together they show it all. */
export default function SoundHalves() {
  return (
    <div role="img" aria-label="42 days" className="w-20 text-center text-4xl leading-16">
      <div className="h-8 overflow-hidden border-b">
        <div className="h-16">42</div>
      </div>
      <div className="flex h-8 items-end overflow-hidden">
        <div className="h-16 w-full">42</div>
      </div>
    </div>
  );
}
