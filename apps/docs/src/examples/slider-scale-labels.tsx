import { Slider, SliderLabel, SliderMarks } from "glowyx-ui";

const sizes = ["Tiny", "Small", "Medium", "Large", "Huge"];

export default function SliderScaleLabels() {
  return (
    <Slider defaultValue={2} max={4} name="text-size" className="w-full max-w-sm">
      <SliderLabel>Text size</SliderLabel>
      <SliderMarks values="steps" labels={sizes} />
    </Slider>
  );
}
