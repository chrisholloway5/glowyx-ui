import {
  Badge,
  Button,
  type ColumnListProps,
  type DataTableModel,
  InlineMessage,
  ResponsivePopover,
  ResponsivePopoverBody,
  ResponsivePopoverContent,
  ResponsivePopoverHeader,
  ResponsivePopoverTitle,
  ResponsivePopoverTrigger,
  Skeleton,
} from "glowyx-ui";
import { Columns3Icon } from "lucide-react";
import { useState } from "react";
import type { Delivery, labels as ourLabels } from "./table-screen-data";

export interface ColumnsButtonProps {
  table: DataTableModel<Delivery>;
  /** How high the rows are, and the choice of it. */
  density: ColumnListProps["density"];
  labels: typeof ourLabels;
  locale: string;
}

/**
 * Opens the choice of the columns, their order and the height of the rows. Most visits end without it, so its list
 * is fetched when somebody is about to open it.
 */
export function ColumnsButton({ table, density, labels, locale }: ColumnsButtonProps) {
  const [list, setList] = useState<typeof import("./table-screen-column-list")>();
  const [isLost, setLost] = useState(false);
  const fetchList = () => {
    if (list) return;
    setLost(false);
    import("./table-screen-column-list").then(setList, () => setLost(true));
  };
  const hidden = table.columns.length - table.visibleColumns.length;
  const count = new Intl.NumberFormat(locale).format(hidden);

  return (
    <ResponsivePopover onOpenChange={(open) => open && fetchList()}>
      <ResponsivePopoverTrigger
        render={<Button variant="outline" onPointerEnter={fetchList} onFocus={fetchList} />}
      >
        <Columns3Icon aria-hidden="true" />
        {hidden > 0 ? (
          <>
            <span className="sr-only" suppressHydrationWarning>
              {labels.columns.hidden(labels.columnsButton, count)}
            </span>
            <span aria-hidden="true">{labels.columnsButton}</span>
            <Badge
              aria-hidden="true"
              variant="secondary"
              className="tabular-nums"
              suppressHydrationWarning
            >
              {count}
            </Badge>
          </>
        ) : (
          labels.columnsButton
        )}
      </ResponsivePopoverTrigger>
      <ResponsivePopoverContent size="md" align="end">
        <ResponsivePopoverHeader>
          <ResponsivePopoverTitle>{labels.columnsButton}</ResponsivePopoverTitle>
        </ResponsivePopoverHeader>
        <ResponsivePopoverBody>
          {list ? (
            <list.ColumnList
              table={table}
              density={density}
              label={labels.columnsButton}
              size="sm"
              labels={labels.columns}
              moveLabels={labels.move}
            />
          ) : isLost ? (
            <div className="flex flex-wrap items-center gap-3">
              <InlineMessage tone="error" role="alert">
                {labels.columnsLost}
              </InlineMessage>
              <Button size="sm" variant="outline" onClick={fetchList}>
                {labels.retry}
              </Button>
            </div>
          ) : (
            <div role="status" className="flex min-h-80 flex-col gap-3">
              <span className="sr-only">{labels.table.loading}</span>
              {Array.from({ length: 8 }, (_, at) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: they are all the same
                <Skeleton key={at} className="h-6 w-full" />
              ))}
            </div>
          )}
        </ResponsivePopoverBody>
      </ResponsivePopoverContent>
    </ResponsivePopover>
  );
}
