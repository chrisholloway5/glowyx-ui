import {
  Button,
  formatBytes,
  parseCsv,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
import type { GetRowsOptions } from "./export-dialog";
import type { ExportColumn, labels as ourLabels, Row } from "./export-dialog-data";
import { type FileFormat, type FileOptions, sizeOf, textOf } from "./export-dialog-file";

type GetRows = (scope: string, options: GetRowsOptions) => Promise<readonly Row[]>;

export interface FirstRows {
  rows: readonly Row[] | null;
  failed: boolean;
  retry: () => void;
}

/** The first five of the chosen rows, asked for anew when others are chosen. */
export function useFirstRows(getRows: GetRows, scope: string, wanted: boolean): FirstRows {
  const [answer, setAnswer] = useState<{ to: string; rows: readonly Row[] | null } | null>(null);
  const [round, setRound] = useState(0);
  const question = `${scope} ${round}`;
  // A function written anew in each render asks nothing new.
  const ask = useRef(getRows);
  useEffect(() => {
    ask.current = getRows;
  });

  useEffect(() => {
    if (!wanted) return;
    const control = new AbortController();
    const { signal } = control;
    ask.current(scope, { limit: 5, signal }).then(
      (rows) => !signal.aborted && setAnswer({ to: question, rows: rows.slice(0, 5) }),
      () => !signal.aborted && setAnswer({ to: question, rows: null }),
    );
    return () => control.abort();
  }, [question, scope, wanted]);

  const isNew = answer?.to === question;
  return {
    rows: isNew ? answer.rows : null,
    failed: isNew && answer.rows === null,
    retry: () => setRound(round + 1),
  };
}

export interface ExportLookProps {
  first: FirstRows;
  columns: readonly ExportColumn[];
  format: FileFormat;
  options: FileOptions;
  name: string;
  /** How many rows the whole file will have. */
  count: number;
  /** Why there is nothing to look at. */
  missing: string | null;
  onRetry: () => void;
  labels: typeof ourLabels;
}

/** The file's first lines, made by what makes the file. */
export function ExportLook(props: ExportLookProps) {
  const { first, columns, format, options, name, count, missing, onRetry, labels } = props;
  const { rows, failed } = first;
  const whole = rows && !missing ? textOf(rows, columns, format, options) : null;
  const none = textOf([], columns, format, options);

  return (
    <section
      aria-label={labels.look}
      // It stays in sight while the columns are ticked and moved.
      className="flex min-w-0 flex-col gap-2 md:sticky md:top-0 md:self-start"
    >
      <p aria-hidden="true" className="font-medium text-sm">
        {labels.look}
      </p>
      {missing ? (
        <p className="rounded-lg border border-border border-dashed p-4 text-muted-foreground text-sm">
          {missing}
        </p>
      ) : failed ? (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-border p-4 text-sm">
          <p>{labels.noLook}</p>
          <Button variant="outline" size="sm" onClick={onRetry}>
            {labels.again}
          </Button>
        </div>
      ) : whole === null || rows === null ? (
        <Skeleton className="h-56 w-full" />
      ) : (
        <>
          {format === "spreadsheet" ? (
            <Sheet text={whole} columns={columns} label={labels.look} />
          ) : (
            <pre
              // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, for the keyboard as well
              tabIndex={0}
              dir="ltr"
              className="max-h-80 overflow-auto rounded-lg border border-border p-3 font-mono text-xs leading-relaxed focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
            >
              {whole}
            </pre>
          )}
          <p className="wrap-anywhere text-muted-foreground text-sm">
            {labels.about(
              name,
              formatBytes(sizeOf(whole, none, rows.length, count), {
                locale: options.locale,
                digits: 0,
              }),
            )}
          </p>
        </>
      )}
    </section>
  );
}

/** What a spreadsheet makes of the text: it is read back, and not drawn from the rows. */
function Sheet({
  text,
  columns,
  label,
}: {
  text: string;
  columns: readonly ExportColumn[];
  label: string;
}) {
  const [head = [], ...lines] = parseCsv(text);
  const isNumber = (at: number) => columns[at]?.kind === "number";
  return (
    <Table size="sm" lines="grid" surface="card" aria-label={label}>
      <TableHeader>
        <TableRow>
          {head.map((cell, at) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a cell is its place
            <TableHead key={at} numeric={isNumber(at)}>
              {cell}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {lines.map((line, row) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a line is its place
          <TableRow key={row}>
            {line.map((cell, at) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a cell is its place
              <TableCell key={at} numeric={isNumber(at)} className="whitespace-nowrap">
                {cell}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
