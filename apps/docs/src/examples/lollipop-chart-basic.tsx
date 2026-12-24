import { LollipopChart } from "glowyx-ui";

const cities = [
  { city: "Lisbon", nights: 4.8 },
  { city: "Barcelona", nights: 4.6 },
  { city: "Rome", nights: 4.3 },
  { city: "Athens", nights: 4.1 },
  { city: "Istanbul", nights: 3.9 },
  { city: "Paris", nights: 3.8 },
  { city: "Dublin", nights: 3.6 },
  { city: "Vienna", nights: 3.4 },
  { city: "Prague", nights: 3.3 },
  { city: "Budapest", nights: 3.2 },
  { city: "Copenhagen", nights: 3 },
  { city: "Amsterdam", nights: 2.9 },
  { city: "Berlin", nights: 2.8 },
  { city: "Edinburgh", nights: 2.7 },
  { city: "Stockholm", nights: 2.5 },
  { city: "Kraków", nights: 2.4 },
  { city: "Munich", nights: 2.2 },
  { city: "Brussels", nights: 2 },
  { city: "Zurich", nights: 1.9 },
  { city: "Luxembourg", nights: 1.6 },
];

export default function LollipopChartBasic() {
  return (
    <LollipopChart
      data={cities}
      index="city"
      valueKey="nights"
      valueLabel="Nights per visit"
      label="How long guests stay, by city"
      size="sm"
      highlight="Vienna"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
