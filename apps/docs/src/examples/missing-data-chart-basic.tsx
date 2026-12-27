import { MissingDataChart } from "glowyx-ui";

const names = ["Ada", "Ben", "Cleo", "Dov", "Elin", "Fadi", "Greta", "Hao"];
// 600 made-up members: phone numbers were not asked for at first, and a mail address often misses with them.
const members = Array.from({ length: 600 }, (_, i) => ({
  name: `${names[i % 8]} ${i + 1}`,
  phone: i < 180 || i % 9 === 0 ? null : `555 ${1000 + i}`,
  mail: i < 120 || i % 31 === 0 ? "" : `member${i + 1}@example.com`,
  born: i % 13 === 0 ? undefined : 1950 + (i % 50),
}));

export default function MissingDataChartBasic() {
  return (
    <MissingDataChart
      className="w-full max-w-xl"
      rows={members}
      columns={[
        { id: "name", label: "Name" },
        { id: "phone", label: "Phone" },
        { id: "mail", label: "Mail" },
        { id: "born", label: "Year of birth" },
      ]}
      sort="most-missing"
      label="Gaps in the member list"
    />
  );
}
