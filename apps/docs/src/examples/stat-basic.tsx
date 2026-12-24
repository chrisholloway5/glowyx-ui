import { Stat, StatChange, StatLabel, StatValue } from "glowyx-ui";

export default function StatBasic() {
  return (
    <Stat surface="card" className="w-64">
      <StatLabel>Orders</StatLabel>
      <StatValue value={1284} />
      <StatChange value={0.12} from="from last month" />
    </Stat>
  );
}
