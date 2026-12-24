import { cn } from "cn";
import { Fragment } from "react";
import { tokenGroups } from "../content/tokens";
import { SubHeading } from "../site/prose";

/** Every colour of the theme, what it is for first. The circles have the colours of the reader's page. */
export function TokenList() {
  return tokenGroups.map(({ title, tokens }) => (
    <Fragment key={title}>
      <SubHeading>{title}</SubHeading>
      <dl className="flex flex-col divide-y divide-border border-border border-y">
        {tokens.map(({ use, names }) => (
          <div key={use} className="grid gap-x-6 gap-y-2 py-3 sm:grid-cols-2">
            <dt className={cn("wrap-break-word", names.length > 1 && "sm:row-span-2")}>{use}</dt>
            {names.map((name) => (
              <dd key={name} className="flex min-w-0 items-center gap-2.5 sm:col-start-2">
                <span
                  aria-hidden="true"
                  className="size-5 shrink-0 rounded-full border border-input"
                  style={{ backgroundColor: `var(--${name})` }}
                />
                <code className="min-w-0 font-mono text-code wrap-anywhere">--{name}</code>
              </dd>
            ))}
          </div>
        ))}
      </dl>
    </Fragment>
  ));
}
