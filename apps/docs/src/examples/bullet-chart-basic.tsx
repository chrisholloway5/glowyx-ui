import { BulletChart } from "glowyx-ui";

const teams = [
  { team: "North", sales: 268, target: 250, last: 231 },
  { team: "South", sales: 181, target: 220, last: 196 },
  { team: "West", sales: 142, target: 160, last: 118 },
];

export default function BulletChartBasic() {
  return (
    <BulletChart
      label="Sales by team, in thousand dollars"
      data={teams}
      index="team"
      valueKey="sales"
      targetKey="target"
      compareKey="last"
      labels={{ compare: "Last year" }}
      bands={[150, 220, 300]}
      scale="shared"
      indexLabel="Team"
      locale="en-US"
      className="max-w-xl"
    />
  );
}
