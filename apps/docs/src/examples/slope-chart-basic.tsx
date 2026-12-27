import { SlopeChart } from "glowyx-ui";

const teams = [
  { team: "Support", spring: 62, autumn: 81 },
  { team: "Sales", spring: 74, autumn: 70 },
  { team: "Design", spring: 58, autumn: 77 },
  { team: "Finance", spring: 69, autumn: 69 },
  { team: "Warehouse", spring: 41, autumn: 60 },
  { team: "Legal", spring: 77, autumn: 74 },
  { team: "Marketing", spring: 65, autumn: 52 },
  { team: "Research", spring: 80, autumn: 88 },
  { team: "Purchasing", spring: 50, autumn: 57 },
  { team: "Human resources", spring: 71, autumn: 85 },
  { team: "Field service", spring: 46, autumn: 39 },
  { team: "Platform", spring: 55, autumn: 64 },
];

export default function SlopeChartBasic() {
  return (
    <SlopeChart
      data={teams}
      index="team"
      columns={[
        { key: "spring", label: "Spring" },
        { key: "autumn", label: "Autumn" },
      ]}
      size="lg"
      label="How content the teams are, from 0 to 100"
      className="w-full max-w-lg"
    />
  );
}
