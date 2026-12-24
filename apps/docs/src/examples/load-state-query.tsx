"use client";

import {
  Button,
  EmptyState,
  EmptyStateDescription,
  EmptyStateTitle,
  LoadState,
  LoadStateEmpty,
  SegmentedControl,
  SegmentedControlItem,
} from "glowyx-ui";
import { useCallback, useEffect, useState } from "react";

const server: Record<string, string[]> = {
  open: ["Fix the footer on phones", "Write the release notes", "Answer Ben about the invoice"],
  done: ["Move the docs to the new domain", "Order the stickers"],
  late: [],
};

/** Stands in for the hook of your query library: it gives back the same names. */
function useTasks(list: string) {
  const [result, setResult] = useState<{ list: string; data: string[]; at: number }>();
  const [isFetching, setIsFetching] = useState(true);

  const refetch = useCallback(() => {
    setIsFetching(true);
    const timer = setTimeout(() => {
      setResult({ list, data: server[list] ?? [], at: Date.now() });
      setIsFetching(false);
    }, 900);
    return () => clearTimeout(timer);
  }, [list]);
  useEffect(() => refetch(), [refetch]);

  const data = result?.list === list ? result.data : undefined;
  return {
    data,
    error: null,
    status: data ? ("success" as const) : ("pending" as const),
    isFetching,
    dataUpdatedAt: result?.at,
    refetch,
  };
}

export default function LoadStateQuery() {
  const [list, setList] = useState("open");
  const query = useTasks(list);

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <SegmentedControl aria-label="Tasks" size="sm" value={list} onValueChange={setList}>
          <SegmentedControlItem value="open">Open</SegmentedControlItem>
          <SegmentedControlItem value="done">Done</SegmentedControlItem>
          <SegmentedControlItem value="late">Late</SegmentedControlItem>
        </SegmentedControl>
        <Button variant="ghost" size="sm" onClick={query.refetch}>
          Refresh
        </Button>
      </div>
      <LoadState
        label="Tasks"
        status={query.status}
        refetching={query.isFetching}
        isEmpty={!query.data?.length}
        error={query.error}
        updatedAt={query.dataUpdatedAt}
        onRetry={query.refetch}
        rows={3}
        className="min-h-40"
      >
        <LoadStateEmpty>
          <EmptyState>
            <EmptyStateTitle>Nothing is late</EmptyStateTitle>
            <EmptyStateDescription>Tasks past their date show up here.</EmptyStateDescription>
          </EmptyState>
        </LoadStateEmpty>
        <ul className="text-sm">
          {query.data?.map((task) => (
            <li key={task} className="py-2.5">
              {task}
            </li>
          ))}
        </ul>
      </LoadState>
    </div>
  );
}
