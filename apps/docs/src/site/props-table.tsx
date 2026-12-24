import { Kbd, Table, TableCaption } from "glowyx-ui";
import { Fragment } from "react";
import type { ComponentDoc, PropsTable as PropsTableDoc } from "../content/types";
import { TextLink } from "./prose";

// text-start on the cells themselves: browsers centre a th whatever its table says.
const headCell = "border-border border-b px-4 py-2.5 text-start font-medium text-muted-foreground";
const cell = "border-border border-t px-4 py-3 text-start align-top";
const code = "font-mono text-code";

// Below sm, the cells of a row go under each other, so that a phone shows all of them.
const stackedCell = `${cell} max-sm:border-0 max-sm:p-0`;
// The column headers are out of sight there, so the type and the default say what they are. A screen
// reader still has the headers: the empty text after the slash, which Safari knows since 17.4, keeps
// it from reading these labels as well.
const labelledCell = `${stackedCell} max-sm:flex max-sm:flex-wrap max-sm:items-baseline max-sm:gap-x-3 max-sm:before:min-w-14 max-sm:before:text-muted-foreground max-sm:before:content-[attr(data-label)] max-sm:supports-[content:'x'/'x']:before:content-[attr(data-label)/'']`;
// Beside that label, or under it when large text leaves too little room.
const labelledCode = `${code} max-sm:max-w-max max-sm:grow max-sm:basis-36`;

// biome-ignore-start lint/a11y/noRedundantRoles: Safari before 17 drops the roles of a table that CSS doesn't lay out as one
/** A component's props, with the type and default of each, captioned "<component> props". */
export function PropsTable({ table }: { table: PropsTableDoc }) {
  return (
    <div className="flex flex-col gap-2 *:data-[slot=table-container]:rounded-lg *:data-[slot=table-container]:border *:data-[slot=table-container]:border-border">
      <Table
        role="table"
        className="min-w-[36rem] max-sm:flex max-sm:min-w-0 max-sm:flex-col max-sm:wrap-anywhere"
      >
        <TableCaption className="px-4 pt-3 pb-2 font-semibold">
          {table.component} props
        </TableCaption>
        <thead role="rowgroup">
          <tr role="row">
            {["Prop", "Type", "Default", "Description"].map((column) => (
              <th
                key={column}
                role="columnheader"
                scope="col"
                className={`${headCell} max-sm:sr-only`}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {Object.entries(table.rows).map(([name, row]) => (
            <tr
              key={name}
              role="row"
              className="max-sm:flex max-sm:break-inside-avoid max-sm:flex-col max-sm:gap-1 max-sm:border-border max-sm:border-t max-sm:px-4 max-sm:py-3"
            >
              <th role="rowheader" scope="row" className={`${stackedCell} font-normal`}>
                <code
                  dir="ltr"
                  className={`${code} font-medium max-sm:font-semibold max-sm:text-sm`}
                >
                  {name}
                </code>
              </th>
              <td role="cell" data-label="Type" className={labelledCell}>
                <code
                  dir="ltr"
                  className={`${labelledCode} text-muted-foreground max-sm:text-foreground`}
                >
                  {row.type}
                </code>
              </td>
              <td role="cell" data-label="Default" className={labelledCell}>
                {row.default ? (
                  <code dir="ltr" className={labelledCode}>
                    {row.default}
                  </code>
                ) : (
                  <>
                    <span aria-hidden="true">–</span>
                    <span className="sr-only">None</span>
                  </>
                )}
              </td>
              <td role="cell" className={`${stackedCell} leading-6 max-sm:pt-1`}>
                {row.description}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      {table.inherits ? (
        <p className="text-muted-foreground text-sm">
          {table.inherits.text}{" "}
          <TextLink href={table.inherits.href} className="text-foreground">
            {table.inherits.label}
          </TextLink>
          .
        </p>
      ) : null}
    </div>
  );
}
// biome-ignore-end lint/a11y/noRedundantRoles: Safari before 17 drops the roles of a table that CSS doesn't lay out as one

/** "Shift + Tab" → Shift + Tab as keys; "Page Up, Page Down" → Page Up, Page Down. Each key gets its own box. */
function Keys({ keys }: { keys: string }) {
  // The capture group keeps the joining words, so keys sit at even positions and joiners at odd ones.
  const parts = keys.split(/( or | and |, | \+ )/);
  let offset = 0;
  return parts.map((part, position) => {
    const at = offset;
    offset += part.length;
    return position % 2 === 0 ? <Kbd key={at}>{part}</Kbd> : <Fragment key={at}>{part}</Fragment>;
  });
}

/** What each key does, for components that take keyboard input. */
export function KeyboardTable({ keys }: { keys: NonNullable<ComponentDoc["keyboard"]> }) {
  return (
    <div className="*:data-[slot=table-container]:rounded-lg *:data-[slot=table-container]:border *:data-[slot=table-container]:border-border">
      <Table>
        <TableCaption className="sr-only">Keys</TableCaption>
        <thead>
          <tr>
            <th scope="col" className={`${headCell} w-2/5`}>
              Key
            </th>
            <th scope="col" className={headCell}>
              Action
            </th>
          </tr>
        </thead>
        <tbody>
          {keys.map((row) => (
            <tr key={row.keys}>
              <th scope="row" className={`${cell} font-normal`}>
                <Keys keys={row.keys} />
              </th>
              <td className={cell}>{row.action}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}
