import { SunburstChart } from "glowyx-ui";

const spending = {
  name: "2026",
  children: [
    {
      name: "Home",
      children: [
        { name: "Rent", value: 10800 },
        {
          name: "Bills",
          children: [
            { name: "Power", value: 1140 },
            { name: "Water", value: 420 },
            { name: "Internet", value: 480 },
          ],
        },
        { name: "Repairs", value: 640 },
      ],
    },
    {
      name: "Food",
      children: [
        {
          name: "Groceries",
          children: [
            { name: "Market", value: 2350 },
            { name: "Corner shop", value: 910 },
            { name: "Bakery", value: 540 },
          ],
        },
        { name: "Eating out", value: 1680 },
      ],
    },
    {
      name: "Travel",
      children: [
        {
          name: "Train",
          children: [
            { name: "Yearly pass", value: 1290 },
            { name: "Tickets", value: 380 },
          ],
        },
        { name: "Summer", value: 1900 },
      ],
    },
    {
      name: "Children",
      children: [
        { name: "Music", value: 960 },
        { name: "Clothes", value: 870 },
        { name: "Football", value: 310 },
      ],
    },
    { name: "Savings", value: 3000 },
  ],
};

export default function SunburstChartBasic() {
  return (
    <SunburstChart
      data={spending}
      label="Spending of a household"
      format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      size="lg"
      className="w-full"
    />
  );
}
