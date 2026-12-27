import { formatDate, Meter, MeterLabel, MeterValue, Status } from "glowyx-ui";
import type { ReactNode } from "react";
import type { Machine, labels as ourLabels } from "./record-page-data";
import type { Writing } from "./record-page-facts";
import { Panel } from "./record-page-panel";

export interface PartProps extends Writing {
  labels: typeof ourLabels;
  /** The level of the titles in it. */
  headingLevel: 2 | 3;
}

/** The first page: what is broken, when the next service is due and how much it has run. */
export function Overview({
  record: { faults, service },
  children,
  labels,
  headingLevel,
  locale,
}: PartProps & { record: Machine; children: ReactNode }) {
  const write = (value: number) => new Intl.NumberFormat(locale).format(value);
  const day = (value: string) => formatDate(value, { locale });
  const left = service.next - service.hours;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="grid min-w-0 grid-cols-1 gap-4 @3xl/record:grid-cols-2">
        <Panel title={labels.openFaults} headingLevel={headingLevel}>
          {faults.length === 0 ? (
            <p className="text-muted-foreground text-sm">{labels.noFaults}</p>
          ) : (
            <ul className="flex flex-col gap-3 text-sm">
              {faults.map(({ id, day: since, what, solved }) => (
                <li key={id} className="wrap-anywhere">
                  <span className="font-medium">{what}</span>
                  <span className="flex flex-wrap items-center gap-x-3 text-muted-foreground">
                    {!solved && <Status tone="error">{labels.isOpen}</Status>}
                    <span suppressHydrationWarning>
                      {solved
                        ? labels.faultSolved(day(since), day(solved))
                        : labels.faultSince(day(since))}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={labels.next} headingLevel={headingLevel}>
          <Meter
            value={service.hours - service.last}
            max={service.next - service.last}
            tone={left <= 0 ? "error" : "auto"}
            suppressHydrationWarning
            getAriaValueText={() =>
              left > 0 ? labels.nextIn(write(left)) : labels.isDue(write(-left))
            }
          >
            <MeterLabel suppressHydrationWarning>{labels.nextOn(day(service.day))}</MeterLabel>
            <MeterValue suppressHydrationWarning>
              {() => (left > 0 ? labels.nextIn(write(left)) : labels.isDue(write(-left)))}
            </MeterValue>
          </Meter>
        </Panel>
      </div>
      {children}
    </div>
  );
}
