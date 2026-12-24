import { LineChart } from "glowyx-ui";

const hours = [
  { hour: "06:00", celsius: 2.9 },
  { hour: "07:00", celsius: 1.4 },
  { hour: "08:00", celsius: 2.3 },
  { hour: "09:00", celsius: 3.9 },
  { hour: "10:00", celsius: 6.2 },
  { hour: "11:00", celsius: 8.9 },
  { hour: "12:00", celsius: 9.6 },
  { hour: "13:00", celsius: 8.4 },
  { hour: "14:00", celsius: 6.1 },
  { hour: "15:00", celsius: 5.2 },
  { hour: "16:00", celsius: 4.6 },
  { hour: "17:00", celsius: 4.4 },
  { hour: "18:00", celsius: 4.1 },
];

export default function LineChartZones() {
  return (
    <LineChart
      data={hours}
      index="hour"
      series={[{ key: "celsius", label: "Vaccine fridge" }]}
      label="Temperature of the vaccine fridge"
      zones={[
        { from: 8, tone: "error", label: "Too warm" },
        { to: 2, tone: "warning", label: "Too cold" },
      ]}
      format={{ style: "unit", unit: "celsius" }}
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
