"use client";

import {
  Button,
  type DashboardPeriod,
  FilterBar,
  type FilterBarProps,
  type QueryCondition,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "glowyx-ui";
import { type ReactNode, type RefObject, useState } from "react";

export interface FilterSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Where the focus goes when it closes. */
  opener: RefObject<HTMLButtonElement | null>;
  period: DashboardPeriod;
  filters: readonly QueryCondition[];
  onApply: (period: DashboardPeriod, filters: QueryCondition[]) => void;
  title: string;
  apply: string;
  closeLabel: string;
  bar: Omit<FilterBarProps, "value" | "onValueChange">;
  renderPeriod: (
    value: DashboardPeriod,
    onValueChange: (value: DashboardPeriod) => void,
  ) => ReactNode;
}

/** All of it at once, for a phone: what is chosen waits in here until "Apply". */
export default function FilterSheet(props: FilterSheetProps) {
  const { open, onOpenChange, opener, title, apply, closeLabel, bar, renderPeriod } = props;
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent finalFocus={opener} closeLabel={closeLabel}>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        {open && <Draft {...props} bar={bar} apply={apply} renderPeriod={renderPeriod} />}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

/** Mounted while the sheet is open, so that each opening begins with what stands on the page. */
function Draft({
  period: first,
  filters: firstFilters,
  onApply,
  onOpenChange,
  apply,
  bar,
  renderPeriod,
}: FilterSheetProps) {
  const [period, setPeriod] = useState(first);
  const [filters, setFilters] = useState(firstFilters);
  return (
    <>
      <ResponsiveDialogBody className="flex flex-col gap-4">
        {renderPeriod(period, setPeriod)}
        <FilterBar
          {...bar}
          value={filters}
          onValueChange={(next, { condition }) =>
            // One condition for each field: the newest wins.
            setFilters(next.filter((one) => one === condition || one.field !== condition?.field))
          }
        />
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button
          onClick={() => {
            onApply(period, [...filters]);
            onOpenChange(false);
          }}
        >
          {apply}
        </Button>
      </ResponsiveDialogFooter>
    </>
  );
}
