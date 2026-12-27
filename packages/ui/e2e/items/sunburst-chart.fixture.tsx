import { SunburstChart } from "glowyx-ui";

const spending = {
  name: "Year",
  children: [
    {
      name: "Home",
      children: [
        { name: "Rent", value: 108 },
        {
          name: "Bills",
          children: [
            { name: "Power", value: 11 },
            { name: "Water", value: 5 },
            { name: "Internet", value: 6 },
          ],
        },
        { name: "Repairs", value: 7 },
      ],
    },
    {
      name: "Food",
      children: [
        {
          name: "Groceries",
          children: [
            { name: "Market", value: 24 },
            { name: "Corner shop", value: 9 },
            { name: "Bakery", value: 5 },
          ],
        },
        { name: "Eating out", value: 17 },
      ],
    },
    { name: "Savings", value: 30 },
    { name: "食料品", value: 12 },
  ],
};

export const Spending = () => (
  <SunburstChart data={spending} label="Spending" locale="en-US" size="lg" animate="none" />
);

export const Moving = () => (
  <SunburstChart data={spending} label="Spending" locale="en-US" size="lg" />
);

/** Every part as large as its neighbour, so that names stand at every angle. */
const around = {
  name: "Clock",
  children: Array.from({ length: 12 }, (_, i) => ({
    name: `Hour ${i + 1}`,
    children: [
      { name: "First", value: 1 },
      { name: "Second half", value: 1 },
    ],
  })),
};

export const Around = () => (
  <SunburstChart data={around} label="Around" locale="en-US" size="lg" drill={false} />
);
