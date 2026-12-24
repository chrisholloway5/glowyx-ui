import { Sparkline } from "glowyx-ui";

const revenue = [
  1210, 1260, 1190, 1300, 1340, 1280, 1390, 1420, 1370, 1450, 1480, 1440, 1520, 1490, 1560, 1610,
  1580, 1640, 1700, 1660, 1720, 1690, 1780, 1810, 1760, 1850, 1900, 1870, 1940, 1980,
];

export default function SparklineArea() {
  return (
    <Sparkline data={revenue} area label="Revenue, rising over 30 days" className="h-16 w-64" />
  );
}
