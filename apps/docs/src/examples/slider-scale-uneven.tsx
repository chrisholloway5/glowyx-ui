import { Slider, SliderBubble, SliderLabel, SliderMarks } from "glowyx-ui";

const stops = [10, 100, 1_000, 10_000, 100_000];

export default function SliderScaleUneven() {
  return (
    <Slider
      defaultValue={[200, 15_000]}
      min={10}
      max={100_000}
      step={10}
      scale={stops}
      tone="gradient"
      thumbLabels={["Lowest price", "Highest price"]}
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      className="w-full max-w-sm"
    >
      <SliderLabel>Price</SliderLabel>
      <SliderBubble show="always" />
      <SliderMarks values={stops} labels />
    </Slider>
  );
}
