"use client";

import { useStuck } from "glowyx-ui";
import { useRef } from "react";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const hives = [
  { name: "Orchard", honey: [0, 0, 1, 4, 9, 14, 17, 11, 6, 2, 0, 0] },
  { name: "Roof", honey: [0, 0, 2, 5, 11, 13, 12, 9, 5, 1, 0, 0] },
  { name: "Heath", honey: [0, 0, 0, 1, 3, 6, 10, 22, 19, 4, 0, 0] },
];

export default function UseStuckColumn() {
  const corner = useRef<HTMLTableCellElement>(null);
  const stuck = useStuck(corner, { edge: "start" });
  const first = `sticky start-0 bg-card px-4 py-2.5 text-start font-medium transition-shadow ${stuck ? "shadow-[0_0_12px_rgb(0_0_0/0.25)]" : ""} [clip-path:inset(0_-16px)]`;

  return (
    <section
      aria-label="Honey from each hive"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
      tabIndex={0}
      className="w-full max-w-md overflow-x-auto rounded-xl border border-border bg-card text-card-foreground focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <table className="w-max text-sm">
        <caption className="sr-only">Honey from each hive, in kilograms</caption>
        <thead>
          <tr>
            <th ref={corner} scope="col" className={first}>
              Hive
            </th>
            {months.map((month) => (
              <th key={month} scope="col" className="px-4 py-2.5 text-end font-normal">
                {month}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {hives.map(({ name, honey }) => (
            <tr key={name} className="border-border border-t">
              <th scope="row" className={first}>
                {name}
              </th>
              {months.map((month, index) => (
                <td key={month} className="px-4 py-2.5 text-end text-muted-foreground tabular-nums">
                  {honey[index]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
