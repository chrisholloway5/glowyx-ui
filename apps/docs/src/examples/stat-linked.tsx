import { Stat, StatChange, StatGroup, StatLabel, StatValue } from "glowyx-ui";

export default function StatLinked() {
  return (
    <StatGroup label="Support" columns={2} className="w-full max-w-lg">
      <Stat surface="card" render={<a href="#open-tickets" />}>
        <StatLabel>Open tickets</StatLabel>
        <StatValue value={27} />
        <StatChange
          value={5}
          good="down"
          format={{ maximumFractionDigits: 0 }}
          from="since Monday"
        />
      </Stat>
      <Stat surface="card" render={<a href="#first-answer" />}>
        <StatLabel>Time to a first answer</StatLabel>
        <StatValue value={42} unit="minute" />
        <StatChange value={-0.09} good="down" from="since Monday" />
      </Stat>
    </StatGroup>
  );
}
