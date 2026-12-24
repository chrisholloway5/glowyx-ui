import { Fragment } from "react";

/** A long name breaks before a capital: "focusableWhen" over "Disabled". */
export function WithBreaks({ children }: { children: string }) {
  return children.split(/(?<=[a-z])(?=[A-Z])|(?<=[a-z]\.)(?=[a-z])/).map((part, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: the parts of a fixed text, never reordered
    <Fragment key={i}>
      {i > 0 ? <wbr /> : null}
      {part}
    </Fragment>
  ));
}
