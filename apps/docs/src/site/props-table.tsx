import { Fragment } from "react";
import type { ComponentDoc, PropsTable as PropsTableDoc } from "../content/types";

const scroller =
  "overflow-x-auto rounded-lg border border-border outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring/50";
const headCell = "border-border border-b px-4 py-2.5 font-medium text-muted-foreground";
const cell = "border-border border-t px-4 py-3 align-top";
const code = "font-mono text-[0.8125rem]";

/** A component's props, with the type and default of each, captioned "<component> props". */
export function PropsTable({ table }: { table: PropsTableDoc }) {
  return (
    <div className="flex flex-col gap-2">
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: lets keyboard users scroll a wide table */}
      <div tabIndex={0} className={scroller}>
        <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
          <caption className="px-4 pt-3 pb-2 text-left font-semibold">
            {table.component} props
          </caption>
          <thead>
            <tr>
              <th scope="col" className={headCell}>
                Prop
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
          <a
            href={table.inherits.href}
            className="rounded-sm text-foreground underline underline-offset-4 outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {table.inherits.label}
          </a>
          .
        </p>
      ) : null}
    </div>
  );
}

/** "Shift + Tab" → Shift + Tab as keys; "Enter or Space" → Enter or Space. */
function Keys({ keys }: { keys: string }) {
  return keys.split(" or ").map((combo, i) => (
    <Fragment key={combo}>
      {i > 0 ? " or " : null}
      {combo.split(" + ").map((key, j) => (
        <Fragment key={key}>
          {j > 0 ? " + " : null}
          <kbd className="rounded-sm border border-border bg-muted px-1.5 py-0.5 font-mono text-xs">
            {key}
          </kbd>
        </Fragment>
      ))}
    </Fragment>
  ));
}

/** What each key does, for components that take keyboard input. */
export function KeyboardTable({ keys }: { keys: NonNullable<ComponentDoc["keyboard"]> }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <table className="w-full border-collapse text-left text-sm">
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
