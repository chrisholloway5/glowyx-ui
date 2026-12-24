import { AreaChart } from "glowyx-ui";

const rain = [
  { month: "January", rain: 78 },
  { month: "February", rain: 61 },
  { month: "March", rain: 55 },
  { month: "April", rain: 42 },
  { month: "May", rain: 49 },
  { month: "June", rain: 38 },
  { month: "July", rain: 33 },
  { month: "August", rain: 41 },
  { month: "September", rain: 58 },
];

export default function ChartAxisBasic() {
  return (
    <AreaChart
      data={rain}
      index="month"
      series={[{ key: "rain", label: "Rain" }]}
      indexAxis={{ title: "Month" }}
      valueAxis={{ title: "Millimetres of rain", ticks: 3 }}
      label="Rain by month"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
