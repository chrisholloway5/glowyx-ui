import { Card, Stat, StatChange, StatGroup, StatLabel, StatValue } from "glowyx-ui";

export default function StatGroupExample() {
  return (
    <Card className="w-full max-w-4xl overflow-hidden py-0">
      <StatGroup label="The shop in November" columns={4} lines>
        <Stat>
          <StatLabel>Revenue</StatLabel>
          <StatValue
            value={48200}
            format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
          />
          <StatChange value={0.084} from="from October" />
        </Stat>
        <Stat>
          <StatLabel>Visitors</StatLabel>
          <StatValue value={31940} />
          <StatChange value={-0.021} from="from October" />
        </Stat>
        <Stat>
          <StatLabel help="Orders that were sent back within 30 days.">Returns</StatLabel>
          <StatValue value={0.032} format={{ style: "percent", maximumFractionDigits: 1 }} />
          {/* Fewer returns are good news, so the fall is green. */}
          <StatChange value={-0.15} good="down" from="from October" />
        </Stat>
        <Stat>
          <StatLabel>Orders for each customer</StatLabel>
          <StatValue value={1.4} />
          <StatChange value={0} from="from October" />
        </Stat>
      </StatGroup>
    </Card>
  );
}
