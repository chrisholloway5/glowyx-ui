import { Slider, SliderLabel, SliderValue } from "glowyx-ui";

export default function SliderRange() {
  return (
    <Slider
      defaultValue={[200, 800]}
      min={0}
      max={1000}
      step={10}
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      thumbLabels={["Minimum price", "Maximum price"]}
      className="w-full max-w-sm"
    >
      <SliderLabel>Price range</SliderLabel>
      <SliderValue />
    </Slider>
  );
}
