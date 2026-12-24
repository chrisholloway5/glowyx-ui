"use client";

import { type MeasureBand, Meter, MeterLabel, MeterValue } from "glowyx-ui";

const bands: MeasureBand[] = [
  { to: 80, label: "Within your plan", tone: "neutral" },
  { to: 100, label: "Close to the limit", tone: "warning" },
];

const quotas = [
  { name: "Team members", used: 7, limit: 10 },
  { name: "Projects", used: 23, limit: 25 },
  { name: "Emails this month", used: 11_200, limit: 10_000 },
  { name: "Builds this month", used: null, limit: 500 },
];

const number = new Intl.NumberFormat("en-US");

export default function MeterList() {
  return (
    <ul className="flex w-full max-w-md flex-col gap-5">
      {quotas.map(({ name, used, limit }) => {
        const share = used === null ? null : (used / limit) * 100;
        return (
          <li key={name}>
            <Meter
              value={share}
              bands={bands}
              size="sm"
              tone={share !== null && share > 100 ? "error" : "auto"}
              noValueLabel="Not counted yet"
              getAriaValueText={(formatted) => `${formatted} of ${number.format(limit)}`}
            >
              <MeterLabel>{name}</MeterLabel>
              <MeterValue>
                {(formatted) =>
                  used === null ? formatted : `${number.format(used)} of ${number.format(limit)}`
                }
              </MeterValue>
            </Meter>
          </li>
        );
      })}
    </ul>
  );
}
