import { Aurora, Marquee, MotionScope, PauseMotionButton } from "glowyx-ui";

const places = ["Harbour", "Old mill", "Market hall", "Boat house", "Hill garden", "Print shop"];

export default function PauseMotionBasic() {
  return (
    <MotionScope>
      <div className="relative isolate flex w-full flex-col gap-6 overflow-hidden rounded-lg border border-border py-6">
        <Aurora />
        <div className="flex flex-wrap items-center justify-between gap-3 px-6">
          <p className="font-semibold">Open all summer</p>
          <PauseMotionButton />
        </div>
        <Marquee aria-label="Places to visit">
          {places.map((place) => (
            <span key={place} className="font-bold text-2xl">
              {place}
            </span>
          ))}
        </Marquee>
      </div>
    </MotionScope>
  );
}
