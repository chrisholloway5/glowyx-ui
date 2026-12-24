import { Kbd } from "glowyx-ui";
import { Fragment } from "react";
import type { Key } from "../content/item.ts";
import type { PropsTable as PropsTableDoc } from "../content/types.ts";
import { TextLink } from "./prose";
import { cell, codeText as code, headCell, scroller } from "./table-classes";

/** A component's props, or what a hook takes or returns, with the type and default of each. */
export function PropsTable({
  table,
  caption = `${table.component} props`,
  nameHeading = "Prop",
}: {
  table: PropsTableDoc;
  caption?: string;
  /** The heading over the names. */
  nameHeading?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: lets keyboard users scroll a wide table */}
      <div tabIndex={0} className={scroller}>
        <table className="w-full min-w-[36rem] border-collapse text-sm">
          <caption className="px-4 pt-3 pb-2 text-start font-semibold">{caption}</caption>
          <thead>
            <tr>
              <th scope="col" className={headCell}>
                {nameHeading}
              </th>
              <th scope="col" className={headCell}>
                Type
              </th>
              <th scope="col" className={headCell}>
                Default
              </th>
              <th scope="col" className={headCell}>
                Description
              </th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(table.rows).map(([name, row]) => (
              <tr key={name}>
                <th scope="row" className={`${cell} font-normal`}>
                  <code className={`${code} font-medium`}>{name}</code>
                </th>
                <td className={cell}>
                  <code className={`${code} text-muted-foreground`}>{row.type}</code>
                </td>
                <td className={cell}>
                  {row.default ? (
                    <code className={code}>{row.default}</code>
                  ) : (
                    <>
                      <span aria-hidden="true">–</span>
                      <span className="sr-only">None</span>
                    </>
                  )}
                </td>
                <td className={`${cell} leading-6`}>{row.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
export function KeyboardTable({ keys }: { keys: readonly Key[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">Keys</caption>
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
      </table>
    </div>
  );
}
