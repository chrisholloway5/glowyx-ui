import { Slider, SliderInput, SliderLabel, SliderMarks } from "glowyx-ui";

export default function SliderScaleInput() {
  return (
    <Slider
      defaultValue={1200}
      min={0}
      max={5000}
      step={50}
      largeStep={500}
      format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      className="w-full max-w-sm"
    >
      <SliderLabel>Monthly budget</SliderLabel>
      <SliderInput />
      <SliderMarks values={[0, 1000, 2000, 3000, 4000, 5000]} />
    </Slider>
  );
}
