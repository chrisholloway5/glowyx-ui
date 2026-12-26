const half = "absolute inset-x-0 h-1/2 overflow-hidden bg-background";

/** A number on two halves. Each cuts it off, and together they show it all. The one before lies under it. */
export default function SoundHalves() {
  return (
    <div
      role="img"
      aria-label="42 days"
      className="relative h-16 w-20 text-center text-4xl leading-16"
    >
      <div className={`${half} top-0`}>
        <div className="absolute inset-x-0 top-0">42</div>
      </div>
      {["43", "42"].map((days) => (
        <div key={days} className={`${half} bottom-0`}>
          <div className="absolute inset-x-0 bottom-0">{days}</div>
        </div>
      ))}
    </div>
  );
}
