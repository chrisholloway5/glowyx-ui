"use client";

import { cn } from "cn";
import {
  AnchorHeading,
  type AnchorHeadingProps,
  Badge,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TabsContent,
  TabsList,
  TabsSync,
  TabsTrigger,
} from "glowyx-ui";
import type { ReactNode } from "react";

/** A heading with an address, and a button beside it that copies the link. Take it for `h2` and `h3` in MDX. */
export function DocsHeading({ level = 2, className, ...props }: AnchorHeadingProps) {
  return (
    <AnchorHeading
      level={level}
      size="title-md"
      className={cn(
        "print:break-after-avoid",
        props.size === undefined && "mt-12 mb-3 first:mt-0",
        props.size === "title-sm" && "mt-9 mb-2 first:mt-0",
        className,
      )}
      {...props}
    />
  );
}

export interface DocsTabsProps {
  /** The name of the row, for a screen reader. */
  label: string;
  /** All sets with the same one change together, and the choice is kept for the next visit. */
  choice: string;
  tabs: readonly { name: string; content: ReactNode }[];
}

/**
 * The same thing in several languages or for several tools. On paper and without scripts all of them stand
 * one after another, each under its name.
 */
export function DocsTabs({ label, choice, tabs }: DocsTabsProps) {
  return (
    <TabsSync
      syncKey={choice}
      values={tabs.map(({ name }) => name)}
      className="my-6 gap-2 print:gap-4 noscript:gap-4"
    >
      <TabsList
        variant="line"
        size="sm"
        aria-label={label}
        className="print:hidden noscript:hidden"
      >
        {tabs.map(({ name }) => (
          <TabsTrigger key={name} value={name}>
            {name}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map(({ name, content }) => (
        <TabsContent
          key={name}
          value={name}
          keepMounted
          // Tailwind's reset lets nothing show what has the attribute `hidden`, so a class hides it.
          render={(panel) => <div {...panel} hidden={undefined} />}
          className="data-hidden:hidden print:block! noscript:block!"
        >
          <p className="mb-2 hidden font-medium text-sm print:block noscript:block">{name}</p>
          {content}
        </TabsContent>
      ))}
    </TabsSync>
  );
}

export interface DocsOption {
  name: string;
  /** What it takes, such as `boolean`. */
  type?: string;
  /** What it is when nobody sets it. */
  fallback?: string;
  isRequired?: boolean;
  text: ReactNode;
}

export interface DocsOptionsProps {
  /** What they are options of. It stands above the table and is its name. */
  caption: string;
  options: readonly DocsOption[];
  labels?: Partial<typeof optionLabels>;
}

const optionLabels = {
  option: "Option",
  text: "What it does",
  required: "Required",
  fallback: "Default",
};

/** Options as a table with two columns, which a phone has room for. A screen reader reads the name with each cell. */
export function DocsOptions({ caption, options, labels: ownLabels }: DocsOptionsProps) {
  const labels = { ...optionLabels, ...ownLabels };
  const code = "font-mono text-[0.8125rem]/5 wrap-anywhere";
  return (
    <Table containerClassName="my-6" className="table-fixed">
      <TableCaption className="px-0.5 text-start">{caption}</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead
            scope="col"
            className="w-[42%] whitespace-normal ps-0 wrap-anywhere sm:w-[34%]"
          >
            {labels.option}
          </TableHead>
          <TableHead scope="col" className="whitespace-normal pe-0 wrap-anywhere">
            {labels.text}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {options.map(({ name, type, fallback, isRequired, text }) => (
          <TableRow key={name}>
            <TableHead
              scope="row"
              className="h-auto whitespace-normal py-3 ps-0 align-top font-normal text-foreground"
            >
              {/* Code goes from left to right in every language. */}
              <code dir="ltr" className={cn(code, "font-medium")}>
                {name}
              </code>
              {type && (
                <span className="block text-muted-foreground">
                  <code dir="ltr" className={code}>
                    {type}
                  </code>
                </span>
              )}
              {isRequired && (
                <Badge variant="outline" className="mt-1.5">
                  {labels.required}
                </Badge>
              )}
            </TableHead>
            <TableCell className="h-auto whitespace-normal py-3 pe-0 align-top leading-6 wrap-anywhere">
              {text}
              {fallback !== undefined && (
                <span className="block text-muted-foreground">
                  {labels.fallback}{" "}
                  <code dir="ltr" className={code}>
                    {fallback}
                  </code>
                </span>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
