/** The upper half of a number, twice in the same place: nothing shows its feet. */
export default function NarrowHalves() {
  return (
    <div className="grid w-20 text-center text-4xl leading-16">
      {["back", "front"].map((side) => (
        <div key={side} className="h-8 overflow-hidden [grid-area:1/1]">
          <div className="h-16">42</div>
        </div>
      ))}
    </div>
  );
}
