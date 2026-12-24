import { Card, CardDescription, CardHeader, CardTitle, LayoutItem } from "glowyx-ui";

const plans = [
  { name: "Team", text: "Shared themes, review links and one bill for everyone." },
  { name: "Solo", text: "All components for one person." },
  { name: "School", text: "Free for classes." },
  { name: "Agency", text: "A workspace for each client." },
  { name: "Charity", text: "Half the price of Team." },
];

export default function LayoutItemInAGrid() {
  return (
    <div className="grid w-full gap-4 md:grid-cols-3">
      {plans.map(({ name, text }, i) => (
        <LayoutItem key={name} columnSpan={{ md: i === 0 ? 2 : 1 }} render={<Card />}>
          <CardHeader>
            <CardTitle>{name}</CardTitle>
            <CardDescription>{text}</CardDescription>
          </CardHeader>
        </LayoutItem>
      ))}
    </div>
  );
}
