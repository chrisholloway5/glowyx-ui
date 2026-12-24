import {
  Progress,
  Sparkline,
  Stat,
  StatChange,
  StatChart,
  StatDetail,
  StatGroup,
  StatLabel,
  StatValue,
} from "glowyx-ui";

const days = [
  18, 21, 19, 24, 26, 22, 20, 25, 28, 27, 31, 30, 26, 29, 33, 35, 32, 30, 36, 38, 37, 34, 39, 42,
  40, 43, 41, 45, 47, 46,
];

export default function StatWithSparkline() {
  return (
    <StatGroup label="The course" columns={2} className="w-full max-w-xl">
      <Stat surface="tinted">
        <StatLabel>Lessons finished today</StatLabel>
        <StatValue value={46} />
        <StatChange value={0.18} from="in 30 days" />
        <StatChart>
          <Sparkline data={days} area label="Lessons finished on each of the last 30 days" />
        </StatChart>
      </Stat>
      <Stat surface="card">
        <StatLabel>Places taken</StatLabel>
        <StatValue value={164} />
        <StatDetail>of 200</StatDetail>
        <StatChart>
          <Progress value={82} aria-label="Places taken" />
        </StatChart>
      </Stat>
    </StatGroup>
  );
}
