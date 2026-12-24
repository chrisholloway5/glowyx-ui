import { Slider, SliderLabel, SliderMarks, SliderValue } from "glowyx-ui";

export default function SliderScaleCentre() {
  return (
    <Slider
      defaultValue={-20}
      min={-50}
      max={50}
      startPoint={0}
      tone="neutral"
      format={{ signDisplay: "exceptZero" }}
      className="w-full max-w-sm"
    >
      <SliderLabel>Balance</SliderLabel>
      <SliderValue />
      <SliderMarks values={[-50, 0, 50]} labels={["Left", "Middle", "Right"]} />
    </Slider>
  );
}
