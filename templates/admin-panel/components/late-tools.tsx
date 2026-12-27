"use client";

import type { ActiveFiltersProps, DataTableExportProps, DataTableFiltersProps } from "glowyx-ui";
import dynamic from "next/dynamic";
import type * as Tools from "./table-tools";

/*
 * The filters and the export of a list. They come right after the page, which can be read, searched and worked
 * through without them: together they weigh 28 kB. Each keeps its place free until then, so nothing moves:
 * as high as a small button, which the density of the look leaves alone.
 */
const Filters = dynamic(() => import("./table-tools").then((file) => file.DataTableFilters), {
  ssr: false,
}) as unknown as typeof Tools.DataTableFilters;
const Export = dynamic(() => import("./table-tools").then((file) => file.DataTableExport), {
  ssr: false,
}) as unknown as typeof Tools.DataTableExport;
const Active = dynamic(() => import("./table-tools").then((file) => file.ActiveFilters), {
  ssr: false,
}) as unknown as typeof Tools.ActiveFilters;

export const LateFilters = <Row,>({ className = "", ...props }: DataTableFiltersProps<Row>) => (
  <div className={`min-h-[2rem] ${className}`}>
    <Filters {...(props as DataTableFiltersProps<Row>)} />
  </div>
);

export const LateExport = <Row,>(props: DataTableExportProps<Row>) => (
  <div className="ms-auto flex min-h-[2rem] min-w-[5.875rem] justify-end">
    <Export {...props} />
  </div>
);

/** Without a filter it is as high as the room that the list has below its tools. */
export const LateActiveFilters = <Row,>(props: ActiveFiltersProps<Row>) => (
  <div className={props.table.state.filters.length > 0 ? "min-h-[2rem]" : "min-h-2"}>
    <Active {...props} />
  </div>
);
