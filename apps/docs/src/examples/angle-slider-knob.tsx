import { AngleSlider, AngleSliderMark, AngleSliderValue, Field, FieldLabel } from "glowyx-ui";

export default function AngleSliderKnob() {
  return (
    <Field name="loudness" className="w-fit items-center">
      <FieldLabel>Loudness</FieldLabel>
      <AngleSlider variant="knob" max={100} defaultValue={65}>
        <AngleSliderValue />
        <AngleSliderMark value={0}>0</AngleSliderMark>
        <AngleSliderMark value={50}>50</AngleSliderMark>
        <AngleSliderMark value={100}>100</AngleSliderMark>
      </AngleSlider>
    </Field>
  );
}
