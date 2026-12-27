import { cn } from "cn";
import { Badge, Code } from "glowyx-ui";
import { ChevronDownIcon } from "lucide-react";
import { Fragment } from "react";
import type { ApiField, labels as ourLabels } from "./api-reference-page-data";

/** Words, with those between backticks as code. */
export function ApiWords({ children }: { children: string }) {
  return children.split("`").map((part, at) =>
    // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one text, in their order
    at % 2 === 1 ? <Code key={at}>{part}</Code> : <Fragment key={at}>{part}</Fragment>,
  );
}

export interface ApiFieldsProps {
  fields: readonly ApiField[];
  /** What the address of each field begins with: the call, and the way down to here. */
  at: string;
  labels: typeof ourLabels;
}

/** A fold of the browser's own: it opens without a script, for a search in the page, and for an address in it. */
export function ApiFold({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <details className="group/fold mt-2 min-w-0">
      <summary className="-ms-1.5 flex min-h-8 w-fit max-w-full cursor-(--glowyx-cursor-action,pointer) list-none items-center gap-1.5 rounded-md px-1.5 text-muted-foreground text-sm hover:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden">
        <ChevronDownIcon
          aria-hidden="true"
          className="size-4 shrink-0 -rotate-90 transition-[rotate] duration-150 group-open/fold:rotate-0 motion-reduce:transition-none rtl:rotate-90 rtl:group-open/fold:rotate-0"
        />
        <span className="min-w-0 wrap-anywhere">{name}</span>
      </summary>
      <div className="mt-1 border-border border-s ps-4">{children}</div>
    </details>
  );
}

/** Fields as a list, with those in them as lists of their own. Each has an address. */
export function ApiFields({ fields, at, labels }: ApiFieldsProps) {
  return (
    <ul className="m-0 list-none p-0">
      {fields.map((field) => {
        const { name, type, text, isRequired, rule, fallback, values, deprecated } = field;
        const id = `${at}.${name}`;
        const small = "mt-1 text-muted-foreground text-sm/6 wrap-anywhere";
        return (
          <li
            key={name}
            id={id}
            className="min-w-0 border-border border-t py-3 first:border-t-0 target:ps-3 target:shadow-[inset_2px_0_var(--primary)] rtl:target:shadow-[inset_-2px_0_var(--primary)] forced-colors:target:border-s-2"
          >
            <p className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <a
                href={`#${encodeURIComponent(id)}`}
                dir="ltr"
                className={cn(
                  "rounded-sm font-medium font-mono text-sm wrap-anywhere underline-offset-4 hover:underline focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-2",
                  deprecated && "line-through decoration-muted-foreground",
                )}
              >
                {name}
              </a>
              <span className="text-muted-foreground text-xs">{type}</span>
              {isRequired && <span className="font-medium text-xs">{labels.required}</span>}
              {deprecated && <Badge variant="outline">{labels.deprecated}</Badge>}
            </p>
            {text && (
              <p className="mt-1 text-pretty text-sm/6 wrap-break-word">
                <ApiWords>{text}</ApiWords>
              </p>
            )}
            {typeof deprecated === "string" && (
              <p className={small}>
                {labels.instead} <Code>{deprecated}</Code>
              </p>
            )}
            {rule && (
              <p className={small}>
                <ApiWords>{rule}</ApiWords>
              </p>
            )}
            {values && (
              <p className={small}>
                {labels.values}{" "}
                {values.map((value, index) => (
                  <Fragment key={value}>
                    {index > 0 && ", "}
                    <Code>{value}</Code>
                  </Fragment>
                ))}
              </p>
            )}
            {fallback !== undefined && (
              <p className={small}>
                {labels.fallback} <Code>{fallback}</Code>
              </p>
            )}
            {field.fields && (
              <ApiFold name={labels.fieldsOf(field.fields.length, name)}>
                <ApiFields fields={field.fields} at={id} labels={labels} />
              </ApiFold>
            )}
            {field.choices && (
              <div className="mt-2">
                <p className="text-muted-foreground text-sm">{labels.choices}</p>
                {field.choices.map((choice) => (
                  <ApiFold
                    key={choice.name}
                    name={labels.choice(choice.name, choice.fields.length)}
                  >
                    <ApiFields fields={choice.fields} at={`${id}.${choice.name}`} labels={labels} />
                  </ApiFold>
                ))}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
