import { DiffViewer } from "glowyx-ui";

const before = `import { toDate } from "./parse";

/** The days from one date to another. */
export function daysBetween(from: string, to: string) {
  const start = new Date(from);
  const end = new Date(to);
  return (end - start) / 86400000;
}

export function isWeekend(day: string) {
  const weekday = toDate(day).getDay();
  return weekday === 0 || weekday === 6;
}
`;

const after = `import { toDate } from "./parse";

const DAY = 24 * 60 * 60 * 1000;

/** The whole days from one date to another. */
export function daysBetween(from: string, to: string) {
  const start = toDate(from);
  const end = toDate(to);
  return Math.round((end.getTime() - start.getTime()) / DAY);
}

export function isWeekend(day: string) {
  const weekday = toDate(day).getDay();
  return weekday === 0 || weekday === 6;
}
`;

export default function DiffViewerBasic() {
  return <DiffViewer before={before} after={after} title="days.ts" />;
}
