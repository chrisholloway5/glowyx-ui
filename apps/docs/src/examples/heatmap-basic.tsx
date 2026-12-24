import { Heatmap } from "glowyx-ui";

const hours = [
  { key: "h9", label: "9:00" },
  { key: "h11", label: "11:00" },
  { key: "h13", label: "13:00" },
  { key: "h15", label: "15:00" },
  { key: "h17", label: "17:00" },
  { key: "h19", label: "19:00" },
  { key: "h21", label: "21:00" },
] as const;

const orders = [
  { day: "Monday", h9: 4, h11: 11, h13: 26, h15: 14, h17: 18, h19: 31, h21: 9 },
  { day: "Tuesday", h9: 6, h11: 14, h13: 29, h15: 12, h17: 21, h19: 34, h21: 11 },
  { day: "Wednesday", h9: 5, h11: 13, h13: 31, h15: 16, h17: 19, h19: 37, h21: 12 },
  { day: "Thursday", h9: 7, h11: 15, h13: 33, h15: 17, h17: 24, h19: 41, h21: 16 },
  { day: "Friday", h9: 8, h11: 19, h13: 38, h15: 22, h17: 35, h19: 58, h21: 33 },
  { day: "Saturday", h9: 12, h11: 27, h13: 44, h15: 36, h17: 42, h19: 63, h21: 47 },
  { day: "Sunday", h9: null, h11: 21, h13: 39, h15: 28, h17: 26, h19: 29, h21: 0 },
];

export default function HeatmapBasic() {
  return (
    <Heatmap
      data={orders}
      index="day"
      series={hours}
      valueLabel={{ one: "{value} order", other: "{value} orders" }}
      label="Orders by day and hour"
      indexLabel="Day"
      noValueLabel="Closed"
      locale="en-US"
      className="w-full max-w-lg"
    />
  );
}
