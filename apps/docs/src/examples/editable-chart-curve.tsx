import { EditableChart } from "glowyx-ui";

const heating = [
  { hour: "00:00", degrees: 16 },
  { hour: "04:00", degrees: 16 },
  { hour: "08:00", degrees: 20.5 },
  { hour: "12:00", degrees: 19 },
  { hour: "16:00", degrees: 21 },
  { hour: "20:00", degrees: 20 },
];

export default function EditableChartCurve() {
  return (
    <EditableChart
      data={heating}
      index="hour"
      valueKey="degrees"
      valueLabel="Temperature"
      curve="smooth"
      step={0.5}
      min={5}
      max={30}
      format={{ style: "unit", unit: "celsius" }}
      label="Heating through the day"
      className="w-full max-w-lg"
    />
  );
}
