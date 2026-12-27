import { Button, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "glowyx-ui";
import { ChevronLeftIcon, ChevronRightIcon, LockIcon } from "lucide-react";
import { useState } from "react";
import type { Plan, Tally } from "./bulk-change-apply";
import type { BulkField, labels as ourLabels, Value, Values } from "./bulk-change-data";

export interface ChangeLookProps {
  plan: Plan;
  /** What your server has counted, where the page doesn't have all of them. */
  tally: Tally | null;
  /** How many match, where the plan is only an example. */
  matching: number | undefined;
  /** The fields that are changed. Only these are shown. */
  fields: readonly BulkField[];
  labels: typeof ourLabels;
  locale: string;
}

const perPage = 10;

/** What the changes make of the records: ten at a time, and beneath them those that stay as they are. */
export function ChangeLook({ plan, tally, matching, fields, labels, locale }: ChangeLookProps) {
  const { changed, locked } = plan;
  const isExample = matching !== undefined;
  // An example says nothing about the others: what is written below it is your server's number.
  const same = isExample
    ? tally
      ? tally.all - tally.changed - (tally.locked ?? 0)
      : 0
    : plan.same.length;
  const lockedCount = isExample ? (tally?.locked ?? 0) : locked.length;
  const number = new Intl.NumberFormat(locale);
  const [wanted, setPage] = useState(0);
  // Another choice may leave fewer of them than the page that was open.
  const last = Math.max(0, Math.ceil(changed.length / perPage) - 1);
  const page = Math.min(wanted, last);
  const first = page * perPage;
  const shown = changed.slice(first, first + perPage);

  return (
    <section aria-label={labels.look} className="flex min-w-0 flex-col gap-3">
      <div className="flex min-h-8 items-center justify-between gap-3">
        <p aria-hidden="true" className="font-medium text-sm">
          {labels.look}
        </p>
        {last > 0 && (
          <div className="flex items-center gap-1 text-muted-foreground text-sm">
            <span role="status" className="me-1 tabular-nums">
              {labels.range(
                number.format(first + 1),
                number.format(first + shown.length),
                number.format(changed.length),
              )}
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={labels.previous}
              aria-disabled={page === 0}
              onClick={() => setPage(Math.max(0, page - 1))}
            >
              <ChevronLeftIcon aria-hidden="true" className="rtl:rotate-180" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={labels.next}
              aria-disabled={page === last}
              onClick={() => setPage(Math.min(last, page + 1))}
            >
              <ChevronRightIcon aria-hidden="true" className="rtl:rotate-180" />
            </Button>
          </div>
        )}
      </div>
      {fields.length === 0 ? (
        <p className="rounded-lg border border-border border-dashed p-4 text-muted-foreground text-sm">
          {labels.noLook}
        </p>
      ) : (
        shown.length > 0 && (
          <Table size="sm" surface="card" aria-label={labels.look}>
            <TableHeader>
              <TableRow>
                <TableHead>{labels.record}</TableHead>
                <TableHead>{labels.before}</TableHead>
                <TableHead>{labels.after}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map(({ record, after }) => (
                <TableRow key={record.id}>
                  <TableCell
                    render={<th scope="row" />}
                    className="wrap-anywhere min-w-24 text-start align-top font-normal"
                  >
                    {record.name}
                  </TableCell>
                  <TableCell className="min-w-24 align-top text-muted-foreground">
                    <Listed values={record.values} fields={fields} labels={labels} />
                  </TableCell>
                  <TableCell className="min-w-24 align-top">
                    <Listed values={after} fields={fields} labels={labels} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )
      )}
      {fields.length > 0 && isExample && (
        <p className="text-muted-foreground text-sm">
          {labels.example(number.format(changed.length), number.format(tally?.all ?? matching))}
        </p>
      )}
      {fields.length > 0 && same > 0 && (
        <p className="text-muted-foreground text-sm">{labels.same(same, number.format(same))}</p>
      )}
      {lockedCount > 0 && (
        <div className="flex flex-col gap-1.5 text-sm">
          <p className="flex items-center gap-2 font-medium">
            <LockIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            {labels.locked(lockedCount, number.format(lockedCount))}
          </p>
          {!isExample && (
            <ul className="flex max-h-40 list-none flex-col gap-1 overflow-y-auto ps-6 text-muted-foreground">
              {locked.map(({ id, name, locked }) => (
                <li key={id} className="wrap-anywhere">
                  <span className="text-foreground">{name}</span>: {locked}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

/** A record's values in the changed fields, with the fields' names when there are several. */
function Listed({
  values,
  fields,
  labels,
}: {
  values: Values;
  fields: readonly BulkField[];
  labels: typeof ourLabels;
}) {
  const written = (value: Value | undefined) =>
    (typeof value === "string" ? value : value?.join(", ")) || labels.nothing;
  return fields.map(({ id, label }) => (
    <span key={id} className="wrap-anywhere block">
      {fields.length > 1 && <span className="text-muted-foreground">{label}: </span>}
      {written(values[id])}
    </span>
  ));
}
