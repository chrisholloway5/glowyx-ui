import { Slider, SliderBubble, SliderMarks } from "glowyx-ui";

const bands = [
  { name: "Bass", level: 4 },
  { name: "Middle", level: -2 },
  { name: "Treble", level: 6 },
];

export default function SliderScaleVertical() {
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-4">
      {bands.map(({ name, level }) => (
        <div key={name} className="flex w-28 flex-col items-center gap-2 text-sm">
          <Slider
            orientation="vertical"
            defaultValue={level}
            min={-12}
            max={12}
            startPoint={0}
            size="sm"
            aria-label={name}
            format={{ signDisplay: "exceptZero" }}
          >
            <SliderMarks values={[-12, 0, 12]} labels={["−12", "0", "+12"]} />
            <SliderBubble />
          </Slider>
          <span aria-hidden="true">{name}</span>
        </div>
      ))}
    </div>
  );
}
