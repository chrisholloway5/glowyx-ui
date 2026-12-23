import { Slider, SliderLabel, SliderValue } from "glowyx-ui";

export default function SliderBasic() {
  return (
    <Slider defaultValue={40} className="w-full max-w-sm">
      <SliderLabel>Volume</SliderLabel>
      <SliderValue />
    </Slider>
  );
}
