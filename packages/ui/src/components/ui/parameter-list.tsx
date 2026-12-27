import { cn } from "cn";
import { ChevronRightIcon, HashIcon } from "lucide-react";
import {
  Children,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactNode,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type CodeTokenKind, codeTokenClasses } from "../../lib/highlight-code.js";
import { linkTo } from "../../lib/script-address.js";
import { unwrapElement } from "../../lib/unwrap-element.js";

export interface ParameterLabels {
  /** Beside the name of one that can't be left out. Default `"Required"`. */
  required: string;
  /** Beside the name of one that is on its way out. Default `"Deprecated"`. */
  deprecated: string;
  /** Before a type, for screen readers, which don't see its colours. Default `"Type"`. */
  type: string;
  /** Before the value it has when it is left out. Default `"Default"`. */
  default: string;
  /** Before an example. Default `"Example"`. */
  example: string;
  /** Default `"Since 2.1"`. */
  since: (version: string) => string;
  /** What opens the fields in it. Default `"3 fields of address"`. */
  fields: (count: number, name: string) => string;
  /** What opens the rest of a long type. Default `"12 more values"`. */
  more: (count: number) => string;
  /** The link to its own address. Default `"Link to size"`. */
  link: (name: string) => string;
}

/** What is said about a parameter, as data and as props alike. */
interface ParameterFacts {
  /** As people write it in code: `"size"`, `"X-Request-Id"`. */
  name: string;
  /** As TypeScript writes it: `'"sm" | "md"'`. A long union is folded. */
  type?: string | undefined;
  /** Default `false`. */
  required?: boolean | undefined;
  /** What counts when it is left out, as code. An empty text is shown as `""`. */
  default?: string | number | boolean | null | undefined;
  description?: ReactNode | undefined;
  /** `true`, or the reason and what to use instead. */
  deprecated?: ReactNode | undefined;
  /** The version that brought it. */
  since?: string | undefined;
  /** A value that somebody could write, as code. */
  example?: string | undefined;
}

/** One parameter as data. */
export interface ParameterListItem extends ParameterFacts {
  /** Its address on the page, in place of the one made from `idPrefix` and its name. */
  id?: string | undefined;
  /** What stands in it, such as the fields of an object. They open below it. */
  fields?: readonly ParameterListItem[] | undefined;
}

export interface ParameterListOwnProps {
  /** The parameters as data, in place of `Parameter`s. */
  items?: readonly ParameterListItem[] | undefined;
  /**
   * `columns` puts name, type and description beside each other, and below each other in a list narrower
   * than 40rem. `stacked` always has the description below. Default `"columns"`.
   */
  layout?: "columns" | "stacked" | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The order of the `items`, and of what is in them. Default `"given"`. */
  sort?: "given" | "required-first" | "by-name" | undefined;
  /** Gives each of the `items` an address of its own, and a link to it: `button` makes `#button-size`. */
  idPrefix?: string | undefined;
  /** How many levels of `fields` are open at first. Default `0`. */
  openDepth?: number | undefined;
  /** Where the names of types lead: `{ Money: "/docs/money" }`. */
  typeLinks?: Readonly<Record<string, string>> | undefined;
  /** The words of the `items`. */
  labels?: Partial<ParameterLabels> | undefined;
}

export type ParameterListProps = ParameterListOwnProps & PartProps<"dl">;

const defaultLabels: ParameterLabels = {
  required: "Required",
  deprecated: "Deprecated",
  type: "Type",
  default: "Default",
  example: "Example",
  since: (version) => `Since ${version}`,
  fields: (count, name) => `${count} ${count === 1 ? "field" : "fields"} of ${name}`,
  more: (count) => `${count} more ${count === 1 ? "value" : "values"}`,
  link: (name) => `Link to ${name}`,
};

/**
 * Three columns, the last two in fixed shares of the whole list: so lists below each other line up without
 * measuring, and so do the fields in a parameter, whose names alone give the room for standing in.
 */
const wide = {
  row: "group-data-[layout=columns]/parameters:@min-[40rem]/parameter-list:grid group-data-[layout=columns]/parameters:@min-[40rem]/parameter-list:grid-cols-[minmax(0,1fr)_calc((100cqi_-_3rem)*0.31)_calc((100cqi_-_3rem)*0.45)] group-data-[layout=columns]/parameters:@min-[40rem]/parameter-list:grid-rows-[auto_1fr] group-data-[layout=columns]/parameters:@min-[40rem]/parameter-list:gap-x-6",
  // Name and description stand beside type and default, whichever of them is the tallest.
  name: "group-data-[layout=columns]/parameters:@min-[40rem]/parameter-list:row-span-2",
  type: "group-data-[layout=columns]/parameters:@min-[40rem]/parameter-list:col-start-2 group-data-[layout=columns]/parameters:@min-[40rem]/parameter-list:row-start-1",
  default:
    "group-data-[layout=columns]/parameters:@min-[40rem]/parameter-list:col-start-2 group-data-[layout=columns]/parameters:@min-[40rem]/parameter-list:row-start-2",
  text: "group-data-[layout=columns]/parameters:@min-[40rem]/parameter-list:col-start-3 group-data-[layout=columns]/parameters:@min-[40rem]/parameter-list:row-span-2 group-data-[layout=columns]/parameters:@min-[40rem]/parameter-list:row-start-1",
  fields:
    "group-data-[layout=columns]/parameters:@min-[40rem]/parameter-list:col-span-full group-data-[layout=columns]/parameters:@min-[40rem]/parameter-list:row-start-3",
};

const code =
  "[font-family:var(--glowyx-font-mono,var(--font-mono,ui-monospace,monospace)),ui-monospace,monospace] text-[0.8125rem]";
const summaryClasses =
  "relative flex min-h-6 w-fit cursor-(--glowyx-cursor-action,pointer) list-none items-center gap-1 rounded-sm text-muted-foreground text-xs hover:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring [&::-webkit-details-marker]:hidden";

/** Points down in what is open. By its own parent, since one that is open may hold one that isn't. */
const Arrow = () => (
  <ChevronRightIcon
    data-slot="parameter-arrow"
    aria-hidden="true"
    className="size-3.5 shrink-0 transition-transform duration-150 motion-reduce:transition-none rtl:rotate-180 [[open]>summary>&]:rotate-90!"
  />
);

/** How many children there are, also in a fragment. */
function countOf(children: ReactNode): number {
  let count = 0;
  Children.forEach(children, (given) => {
    const child = unwrapElement(given);
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      count += countOf(child.props.children);
    } else if (child !== null && child !== undefined && typeof child !== "boolean") count += 1;
  });
  return count;
}

const order = {
  given: () => 0,
  "required-first": (a: ParameterListItem, b: ParameterListItem) =>
    Number(b.required ?? false) - Number(a.required ?? false),
  // In one language, or a server and a browser could put them in different orders.
  "by-name": (a: ParameterListItem, b: ParameterListItem) => a.name.localeCompare(b.name, "en"),
};

/**
 * Documents the props of a component, the settings of a tool or the fields of an API: names with their
 * type, default and meaning, as a real `dl`. Give it `items`, or `Parameter`s. Works without a script.
 */
export const ParameterList = forwardRef<HTMLElement, ParameterListProps>(function ParameterList(
  {
    items,
    layout = "columns",
    size = "md",
    sort = "given",
    idPrefix,
    openDepth = 0,
    typeLinks,
    labels,
    children,
    ...props
  },
  ref,
) {
  const taken = new Set<string>();
  /** An address of its own for each, also where two have one name. */
  const idOf = (path: string) => {
    if (idPrefix === undefined) return undefined;
    const words = `${idPrefix}-${path}`.replace(/\s+/g, "-");
    let id = words;
    for (let count = 2; taken.has(id); count += 1) id = `${words}-${count}`;
    taken.add(id);
    return id;
  };
  const draw = (list: readonly ParameterListItem[], depth: number, parent?: string): ReactNode =>
    [...list].sort(order[sort]).map(({ fields, id, ...facts }, at) => {
      const path = parent === undefined ? facts.name : `${parent}.${facts.name}`;
      return (
        <Parameter
          // biome-ignore lint/suspicious/noArrayIndexKey: two may have one name, and none has a state.
          key={`${facts.name} ${at}`}
          {...facts}
          {...{ parent, typeLinks, labels }}
          id={id ?? idOf(path)}
          defaultOpen={depth < openDepth}
        >
          {fields && fields.length > 0 ? draw(fields, depth + 1, path) : null}
        </Parameter>
      );
    });

  const all = items ? draw(items, 0) : children;
  const list = usePart(
    "dl",
    "parameter-list",
    cn(
      "group/parameters @container/parameter-list m-0 block w-full min-w-0 text-foreground",
      size === "sm" ? "text-[0.8125rem]/5" : "text-sm/6",
    ),
    { ...props, children: all },
    ref,
    { "data-layout": layout, "data-size": size },
  );
  return countOf(all) > 0 ? list : null;
});

export interface ParameterOwnProps extends ParameterFacts {
  /** Its address on the page. With one it has a link to itself. */
  id?: string | undefined;
  /** What it is a field of, written before its name: `"address"`. */
  parent?: string | undefined;
  /** Whether the fields in it are open at first. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Where the names of types lead: `{ Money: "/docs/money" }`. */
  typeLinks?: Readonly<Record<string, string>> | undefined;
  labels?: Partial<ParameterLabels> | undefined;
  /** The `Parameter`s that stand in it. */
  children?: ReactNode | undefined;
}

export type ParameterProps = ParameterOwnProps &
  Omit<PartProps<"div">, keyof ParameterOwnProps | "default">;

/** A place to break behind the dots of a path. */
const breakable = (path: string) =>
  path.split(/(?<=\.)/).map((part, at) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: parts of one text, which have no state.
    <Fragment key={at}>
      {at > 0 && <wbr />}
      {part}
    </Fragment>
  ));

/** One parameter: a term with what is to be known about it. */
export const Parameter = forwardRef<HTMLElement, ParameterProps>(function Parameter(
  {
    name,
    type,
    required = false,
    default: usual,
    description,
    deprecated,
    since,
    example,
    id,
    parent,
    defaultOpen = false,
    typeLinks,
    labels,
    children,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const path = parent === undefined ? name : `${parent}.${name}`;
  const count = countOf(children);
  const isLeaving = deprecated !== undefined && deprecated !== null && deprecated !== false;
  const reason = isLeaving && deprecated !== true && deprecated !== "" ? deprecated : null;
  // Spaces alone would be as invisible as nothing.
  const usually =
    typeof usual === "string" && usual.trim() === "" ? JSON.stringify(usual) : String(usual);
  const hasText = Boolean(reason || description || example);

  return usePart(
    "div",
    "parameter",
    cn(
      // Holds the hidden words, which would otherwise escape a scrolling container.
      "group/parameter relative flex min-w-0 scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+1rem)] flex-wrap items-baseline gap-x-3 gap-y-1 border-border border-t py-(--glowyx-parameter-list-gap,--spacing(3)) first:border-t-0 group-data-[size=sm]/parameters:py-(--glowyx-parameter-list-gap,--spacing(2))",
      // Where an address has led to. The tint goes past the text at both sides, and takes no room.
      "target:bg-(--glowyx-parameter-tint) target:shadow-[0.5rem_0_0_var(--glowyx-parameter-tint),-0.5rem_0_0_var(--glowyx-parameter-tint)] [--glowyx-parameter-tint:color-mix(in_oklab,--theme(--color-primary)_8%,transparent)] forced-colors:target:outline-2 forced-colors:target:outline-[Highlight]",
      wide.row,
    ),
    {
      ...props,
      children: (
        <>
          <dt
            data-slot="parameter-term"
            className={cn("flex min-w-0 flex-wrap items-baseline gap-x-2", wide.name)}
          >
            <code
              data-slot="parameter-name"
              dir="ltr"
              className={cn(
                code,
                "wrap-anywhere min-w-0 font-medium",
                isLeaving && "text-muted-foreground",
              )}
            >
              {parent !== undefined && (
                <span data-slot="parameter-parent" className="font-normal text-muted-foreground">
                  {breakable(`${parent}.`)}
                </span>
              )}
              {parent !== undefined && <wbr />}
              {breakable(name)}
            </code>
            {required && (
              <span data-slot="parameter-required" className="font-medium text-primary text-xs/5">
                {words.required}
              </span>
            )}
            {isLeaving && (
              <span
                data-slot="parameter-deprecated"
                className="rounded-sm bg-warning px-1.5 font-medium text-warning-foreground text-xs/5 [print-color-adjust:exact] forced-colors:border"
              >
                {words.deprecated}
              </span>
            )}
            {since && (
              <span data-slot="parameter-since" className="text-muted-foreground text-xs/5">
                {words.since(since)}
              </span>
            )}
            {id !== undefined && (
              <a
                data-slot="parameter-link"
                href={`#${encodeURIComponent(id)}`}
                aria-label={words.link(path)}
                // A finger can't rest on a line to see what is there.
                className="-my-1 -ms-2 -me-3 inline-flex size-6 shrink-0 items-center justify-center self-center rounded-sm text-muted-foreground opacity-0 transition-opacity duration-150 hover:text-primary focus-visible:opacity-100 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring motion-reduce:transition-none pointer-coarse:opacity-100 print:hidden [[data-slot=parameter]:hover>dt>&]:opacity-100 [[data-slot=parameter]:target>dt>&]:opacity-100"
              >
                <HashIcon data-slot="parameter-link-icon" aria-hidden="true" className="size-3.5" />
              </a>
            )}
          </dt>
          {type && (
            <dd data-slot="parameter-kind" className={cn("m-0 min-w-0", wide.type)}>
              <span data-slot="parameter-word" className="sr-only">
                {words.type}{" "}
              </span>
              <ParameterType links={typeLinks} moreLabel={words.more}>
                {type}
              </ParameterType>
            </dd>
          )}
          {usual !== undefined && (
            <dd
              data-slot="parameter-default"
              className={cn("m-0 min-w-0 text-muted-foreground", wide.default)}
            >
              <span data-slot="parameter-word" className="text-xs">
                {words.default}
              </span>{" "}
              <code
                data-slot="parameter-value"
                dir="ltr"
                className={cn(code, "wrap-anywhere whitespace-pre-wrap text-foreground")}
              >
                {usually}
              </code>
            </dd>
          )}
          {hasText && (
            <dd
              data-slot="parameter-text"
              className={cn("wrap-break-word m-0 min-w-0 basis-full", wide.text)}
            >
              {reason && <div data-slot="parameter-reason">{reason}</div>}
              {description && (
                <div
                  data-slot="parameter-description"
                  className={isLeaving ? "text-muted-foreground" : undefined}
                >
                  {description}
                </div>
              )}
              {example && (
                <div data-slot="parameter-example" className="text-muted-foreground">
                  <span data-slot="parameter-word" className="text-xs">
                    {words.example}
                  </span>{" "}
                  <code
                    data-slot="parameter-value"
                    dir="ltr"
                    className={cn(code, "wrap-anywhere whitespace-pre-wrap text-foreground")}
                  >
                    {example}
                  </code>
                </div>
              )}
            </dd>
          )}
          {count > 0 && (
            <dd data-slot="parameter-fields" className={cn("m-0 min-w-0 basis-full", wide.fields)}>
              <details data-slot="parameter-details" open={defaultOpen}>
                <summary data-slot="parameter-summary" className={summaryClasses}>
                  <Arrow />
                  {words.fields(count, path)}
                </summary>
                <dl
                  data-slot="parameter-inner"
                  className="m-0 mt-1 min-w-0 border-border border-s ps-(--glowyx-parameter-list-indent,--spacing(4))"
                >
                  {children}
                </dl>
              </details>
            </dd>
          )}
        </>
      ),
    },
    ref,
    {
      id,
      "data-required": required ? "" : undefined,
      "data-deprecated": isLeaving ? "" : undefined,
    },
  );
});

export interface ParameterGroupOwnProps {
  /** What they have in common: `"Query"`. */
  title: ReactNode;
  /** A sentence about all of them. */
  description?: ReactNode | undefined;
  /** Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** A `ParameterList`. */
  children?: ReactNode | undefined;
}

export type ParameterGroupProps = ParameterGroupOwnProps &
  Omit<PartProps<"div">, keyof ParameterGroupOwnProps>;

/** A heading over a list of parameters. Several below each other line up. */
export const ParameterGroup = forwardRef<HTMLElement, ParameterGroupProps>(function ParameterGroup(
  { title, description, headingLevel = 3, children, ...props },
  ref,
) {
  const Heading = `h${headingLevel}` as const;
  return usePart(
    "div",
    "parameter-group",
    "min-w-0 text-foreground",
    {
      ...props,
      children: (
        <>
          <Heading
            data-slot="parameter-group-title"
            className="wrap-break-word m-0 border-border border-b pb-2 font-semibold text-sm/6"
          >
            {title}
          </Heading>
          {description && (
            <div
              data-slot="parameter-group-description"
              className="wrap-break-word pt-2 text-muted-foreground text-sm/6"
            >
              {description}
            </div>
          )}
          {children}
        </>
      ),
    },
    ref,
  );
});

export interface ParameterTypeOwnProps {
  /** The type, as TypeScript writes it. */
  children: string;
  /** Where the names in it lead: `{ Money: "/docs/money" }`. */
  links?: Readonly<Record<string, string>> | undefined;
  /** A union that is longer than so many characters is folded after them. Default `80`. */
  limit?: number | undefined;
  /** What opens the rest. Default `"12 more values"`. */
  moreLabel?: ((count: number) => string) | undefined;
}

export type ParameterTypeProps = ParameterTypeOwnProps &
  Omit<PartProps<"div">, keyof ParameterTypeOwnProps>;

/**
 * Texts, arrows, names, numbers, spaces, and each other sign alone. A quote behind a backslash begins no
 * text: else each of them in a text without an end would be read to the end again.
 */
const sign =
  /"(?:[^"\\]|\\[\s\S])*"|'(?:[^'\\]|\\[\s\S])*'|`(?:[^`\\]|\\[\s\S])*`|\\["'`]|=>|[\p{L}_$][\p{L}\p{N}_$]*|\d[\d._]*|\s+|[\s\S]/gu;
const plainWords = new Set(["true", "false", "null", "undefined", "void", "never"]);

const kindOf = (text: string): CodeTokenKind => {
  if (/^["'`][\s\S]/u.test(text)) return "string";
  if (plainWords.has(text)) return "keyword";
  if (/^\d/.test(text)) return "number";
  return /^[\p{L}_$]/u.test(text) ? "type" : "punctuation";
};

/** The parts of a union: `|` counts where it stands in no bracket, and not in what a function returns. */
function partsOf(type: string): string[][] {
  const parts: string[][] = [[]];
  let depth = 0;
  let isReturned = false;
  for (const text of type.trim().match(sign) ?? []) {
    if (text === "|" && depth === 0 && !isReturned) {
      parts.push([]);
      continue;
    }
    if (/^[([{<]$/.test(text)) depth += 1;
    else if (/^[)\]}>]$/.test(text)) depth = Math.max(0, depth - 1);
    else if (text === "=>" && depth === 0) isReturned = true;
    parts.at(-1)?.push(text);
  }
  // A union may begin with a bar, when it has a line for each part.
  return parts.filter((part) => part.join("").trim() !== "");
}

/** Draws a type in the colours of code. A long union breaks between its parts, and folds. */
export const ParameterType = forwardRef<HTMLElement, ParameterTypeProps>(function ParameterType(
  { children, links, limit = 80, moreLabel = defaultLabels.more, ...props },
  ref,
) {
  const parts = partsOf(children);
  let shown = 0;
  for (let length = 0; shown < parts.length; shown += 1) {
    length += (parts[shown]?.join("").trim().length ?? 0) + 3;
    if (shown > 0 && length > limit) break;
  }
  // One or two take no more room than the words that would open them.
  if (parts.length - shown < 3) shown = parts.length;

  const draw = (some: readonly string[][], from: number) => (
    <code data-slot="parameter-type-code" dir="ltr" className={cn(code, "wrap-anywhere")}>
      {some.map((part, at) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: parts of one text, which have no state.
        <Fragment key={at}>
          {at > 0 && " "}
          {/* In a box of its own, so that it goes to the next line whole. */}
          <span data-slot="parameter-type-part" className="inline-block max-w-full align-baseline">
            {at + from > 0 && <span className={codeTokenClasses.punctuation}>| </span>}
            {part
              .join("")
              .trim()
              .match(sign)
              ?.map((text, i) => {
                const href = links && Object.hasOwn(links, text) ? links[text] : undefined;
                const kind = codeTokenClasses[kindOf(text)];
                // biome-ignore lint/suspicious/noArrayIndexKey: parts of one text, which have no state.
                if (/^\s+$/.test(text)) return <Fragment key={i}> </Fragment>;
                return href === undefined ? (
                  // biome-ignore lint/suspicious/noArrayIndexKey: parts of one text, which have no state.
                  <span key={i} className={kind}>
                    {text}
                  </span>
                ) : (
                  <a
                    // biome-ignore lint/suspicious/noArrayIndexKey: parts of one text, which have no state.
                    key={i}
                    data-slot="parameter-type-link"
                    {...linkTo(href)}
                    className={cn(
                      kind,
                      "rounded-sm underline decoration-current/40 underline-offset-3 hover:decoration-current focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
                    )}
                  >
                    {text}
                  </a>
                );
              })}
          </span>
        </Fragment>
      ))}
    </code>
  );

  return usePart(
    "div",
    "parameter-type",
    "min-w-0",
    {
      ...props,
      children: (
        <>
          {draw(parts.slice(0, shown), 0)}
          {shown < parts.length && (
            <details data-slot="parameter-type-more">
              <summary data-slot="parameter-summary" className={summaryClasses}>
                <Arrow />
                {moreLabel(parts.length - shown)}
              </summary>
              {draw(parts.slice(shown), shown)}
            </details>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});
