import { Kbd } from "glowyx-ui";
import { Fragment } from "react";
import type { Key } from "../content/item.ts";
import type { PropRow, PropsTable as PropsTableDoc } from "../content/types.ts";
import { wear } from "./looks";
import { TextLink, TextWithCode } from "./prose";
import { WithBreaks } from "./with-breaks";

/** What the component can't do without stands first. */
const inOrder = (rows: PropsTableDoc["rows"]): [string, PropRow][] =>
  Object.entries(rows).sort(([, a], [, b]) => Number(b.required ?? 0) - Number(a.required ?? 0));

/** Where a component's table is on its page, for links to it: "reactionbutton-props". */
export const propsTableId = (component: string) =>
  `${component} props`.toLowerCase().replace(/[^a-z0-9]+/g, "-");

// The looks are in app/styles/page.css: classes on each cell made up a third of a page's HTML.
// biome-ignore-start lint/a11y/noRedundantRoles: Safari before 17 drops the roles of a table that CSS doesn't lay out as one
/**
 * A component's props, or what a hook takes or returns, with the type and default of each. In a
 * narrow box each prop is a block of its own, so nothing ever scrolls sideways.
 */
export function PropsTable({
  id,
  table,
  caption = `${table.component} props`,
  nameHeading = "Prop",
  tryIt = {},
}: {
  /** Its address on the page. */
  id?: string;
  table: PropsTableDoc;
  caption?: string;
  /** The heading over the names. */
  nameHeading?: string;
  /** By prop: the id of its control in the live panel. */
  tryIt?: Readonly<Record<string, string>>;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div id={id} className="props-table">
        <table role="table">
          <caption>{caption}</caption>
          <thead role="rowgroup">
            <tr role="row">
              {[nameHeading, "Type", "Default", "Description"].map((column) => (
                <th key={column} role="columnheader" scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {inOrder(table.rows).map(([name, row]) => (
              <tr key={name} role="row">
                <th role="rowheader" scope="row">
                  <code dir="ltr">
                    <WithBreaks>{name}</WithBreaks>
                  </code>
                </th>
                <td role="cell" data-label="Type">
                  <code dir="ltr">{row.type}</code>
                </td>
                {/* Without text the cell takes no room in a narrow box, and its label with it. */}
                <td role="cell" data-label={row.required ? undefined : "Default"}>
                  {row.required ? (
                    <span className="required">Required</span>
                  ) : row.default ? (
                    <code dir="ltr">
                      <WithBreaks>{row.default}</WithBreaks>
                    </code>
                  ) : null}
                </td>
                <td role="cell">
                  <TextWithCode>{row.description}</TextWithCode>
                  {tryIt[name] ? (
                    <a href={`#${tryIt[name]}`} data-needs-script="">
                      Try it<span className="sr-only">: {name}</span>
                    </a>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.inherits ? (
        <p className="text-muted-foreground text-sm">
          <TextWithCode>{table.inherits.text}</TextWithCode>{" "}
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

/** What isn't one key on a keyboard, but a word for some. */
const WORDS = /^(?:Typing|Arrow keys?|Letters?|Digits|Any .+)$/;

/** "Shift + Tab" → Shift + Tab as keys; "Page Up, Page Down" → Page Up, Page Down. Each key gets its own box. */
function Keys({ keys }: { keys: string }) {
  // The capture group keeps the joining words, so keys sit at even positions and joiners at odd ones.
  const parts = keys.split(/( or | and |, | \+ )/);
  let offset = 0;
  return parts.map((part, position) => {
    const at = offset;
    offset += part.length;
    return position % 2 === 0 && !WORDS.test(part) ? (
      <Kbd key={at} {...wear("look-key")}>
        {part}
      </Kbd>
    ) : (
      <Fragment key={at}>{part}</Fragment>
    );
  });
}

/** What each key does, for components that take keyboard input. */
export function KeyboardTable({ keys }: { keys: readonly Key[] }) {
  return (
    <div className="props-table keys">
      <table>
        <caption className="sr-only">Keys</caption>
        <thead>
          <tr>
            <th scope="col">Key</th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          {keys.map((row) => (
            <tr key={row.keys}>
              <th scope="row">
                <Keys keys={row.keys} />
              </th>
              <td>
                <TextWithCode>{row.action}</TextWithCode>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
