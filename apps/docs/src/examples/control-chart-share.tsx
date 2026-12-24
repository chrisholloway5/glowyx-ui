import { ControlChart } from "glowyx-ui";

const checks = [
  { day: "1 Sep", faulty: 6, checked: 210 },
  { day: "2 Sep", faulty: 4, checked: 180 },
  { day: "3 Sep", faulty: 7, checked: 240 },
  { day: "4 Sep", faulty: 2, checked: 90 },
  { day: "5 Sep", faulty: 5, checked: 220 },
  { day: "8 Sep", faulty: 8, checked: 260 },
  { day: "9 Sep", faulty: 3, checked: 150 },
  { day: "10 Sep", faulty: 21, checked: 230 },
  { day: "11 Sep", faulty: 6, checked: 200 },
  { day: "12 Sep", faulty: 1, checked: 70 },
  { day: "15 Sep", faulty: 5, checked: 190 },
  { day: "16 Sep", faulty: 7, checked: 250 },
];
const days = checks.map((day) => ({ ...day, share: day.faulty / day.checked }));

export default function ControlChartShare() {
  return (
    <ControlChart
      data={days}
      index="day"
      valueKey="share"
      kind="share"
      countKey="checked"
      valueLabel="Faulty"
      label="Share of faulty parts by day"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
