import { cn } from "cn";
import { buttonVariants, Navbar, type NavbarProps } from "glowyx-ui";
import { CheckIcon, LifeBuoyIcon, PhoneIcon, XIcon } from "lucide-react";
import type { MouseEventHandler, ReactNode } from "react";
import {
  type FocusStep,
  brand as ourBrand,
  help as ourHelp,
  labels as ourLabels,
  leave as ourLeave,
  steps as ourSteps,
} from "./site-header-focus-data";

export interface SiteHeaderFocusProps extends Omit<NavbarProps, "title" | "children"> {
  brand?: ReactNode;
  /** Where the logo leads. */
  home?: string;
  /** How wide the logo is, in rem. The steps have the room that it leaves. Default 8, which is 128 px. */
  logoWidth?: number;
  /** Two to five, or an empty list. */
  steps?: readonly FocusStep[];
  /** The number of the step that people are at, from 1. One more than there are steps: all is done. */
  current?: number;
  /** Stands in the middle when there are no steps: "Your application". */
  title?: ReactNode;
  help?: { label: string; detail: string; href: string } | null;
  leave?: { label: string; href: string } | null;
  /**
   * Runs before the way out and before the logo, which leads out as well. Call `event.preventDefault()` in
   * it to ask first.
   */
  onLeave?: MouseEventHandler<HTMLAnchorElement>;
  labels?: Partial<typeof ourLabels>;
}

/** The widths of the bar from which all steps stand in it by name. Below, one line says which one it is. */
const widths = [
  { from: 44, list: "@max-[44rem]/bar:hidden", line: "@[44rem]/bar:hidden" },
  { from: 54, list: "@max-[54rem]/bar:hidden", line: "@[54rem]/bar:hidden" },
  { from: 62, list: "@max-[62rem]/bar:hidden", line: "@[62rem]/bar:hidden" },
  { from: 72, list: "@max-[72rem]/bar:hidden", line: "@[72rem]/bar:hidden" },
] as const;
const never = { list: "hidden", line: "" };

/** The same for the words of the two ways out at the end. Below, each is a sign alone. */
const toolWidths = [
  { from: 44, words: "@max-[44rem]/bar:sr-only", sign: "@[44rem]/bar:hidden" },
  { from: 48, words: "@max-[48rem]/bar:sr-only", sign: "@[48rem]/bar:hidden" },
  { from: 54, words: "@max-[54rem]/bar:sr-only", sign: "@[54rem]/bar:hidden" },
  { from: 62, words: "@max-[62rem]/bar:sr-only", sign: "@[62rem]/bar:hidden" },
  { from: 72, words: "@max-[72rem]/bar:sr-only", sign: "@[72rem]/bar:hidden" },
] as const;
const signsOnly = { words: "sr-only", sign: "" };

/** How wide letters are, in parts of the font's size: an i, an M, a Chinese letter, a capital, all others. */
const letters: readonly [RegExp, number][] = [
  [/[\s.,:;'’!|()ijlfrtIїі]/, 0.35],
  [/[mwMW@&ШЩЖЮЫФМшщжюыфмώω]/, 0.9],
  [/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/, 1.02],
  [/\p{Lu}/u, 0.7],
  [/[\u0370-\u04ff]/, 0.6],
  [/[\s\S]/u, 0.57],
];

/** About how many rem some words take, so that the server knows it too. */
const room = (words = "") =>
  0.875 *
  Array.from(words).reduce(
    (sum, letter) => sum + (letters.find(([kind]) => kind.test(letter))?.[1] ?? 0),
    0,
  );

/** How wide the row gets for each `width` of Navbar, in rem. It counts as well, not only the bar. */
const widest = { prose: 34, sm: 40, md: 56, lg: 72, xl: 90, full: 90 } as const;

const focus =
  "rounded-sm focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-2";

/** The head of a page with one task: where people are in it, somebody to ask, a way out, and no other link. */
export function SiteHeaderFocus({
  brand = ourBrand,
  home = "/",
  logoWidth = 8,
  steps = ourSteps,
  current = 1,
  title,
  help = ourHelp,
  leave = ourLeave,
  onLeave,
  labels: ownLabels,
  width = "lg",
  className,
  ...props
}: SiteHeaderFocusProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const count = steps.length;
  const at = Math.max(1, Math.trunc(current) || 1);
  const isOver = count > 0 && at > count;
  // Both sides are as wide as the wider one, so that the middle is the middle.
  const logo = brand ? logoWidth : 0;
  const tools = (help ? room(help.detail) + 3 : 0) + (leave ? room(leave.label) + 1.5 : 0);
  const list = steps.reduce((sum, { label }) => sum + room(label) + 4.25, -2.5);
  /** Whether so many rem fit into a bar, beside the gaps and the page's two edges, and into its row. */
  const fits = (need: number, from: number) =>
    from >= need + (from > 60 ? 5.5 : 4.5) && need + 1.5 <= widest[width];
  const { list: listAt, line: lineAt } =
    widths.find(({ from }) => fits(list + 2 * Math.max(logo, tools), from)) ?? never;
  const line = Math.max(6, ...steps.map(({ label }) => room(label) * 1.1));
  const { words, sign } =
    toolWidths.find(({ from }) => fits(line + 2 * Math.max(logo, tools), from)) ?? signsOnly;
  return (
    <Navbar
      position="static"
      variant="line"
      height="lg"
      width={width}
      {...props}
      className={cn("[container:bar/inline-size]", className)}
    >
      <div className="flex w-full min-w-0 flex-wrap items-center gap-x-2 gap-y-1 @[44rem]/bar:gap-x-3">
        {brand && (
          // A wide logo moves the middle over before it is made smaller.
          <div className="min-w-0 grow basis-auto @[44rem]/bar:min-w-fit @[44rem]/bar:flex-[1_1_0]">
            <a href={home} onClick={onLeave} className={cn("block w-fit max-w-full", focus)}>
              {brand}
              <span className="sr-only">, {labels.home}</span>
            </a>
          </div>
        )}
        {count === 0 && title && <p className="min-w-0 text-center font-medium text-sm">{title}</p>}
        {count > 0 && (
          <>
            <ol
              aria-label={labels.progress}
              className={cn("flex shrink-0 items-center text-sm", listAt)}
            >
              {steps.map(({ label, href }, index) => {
                const isDone = index + 1 < at;
                const isHere = index + 1 === at;
                const inside = (
                  <>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded-full border text-[0.6875rem] tabular-nums [&_svg]:size-3",
                        isHere
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border",
                      )}
                    >
                      {isDone ? <CheckIcon strokeWidth={3} /> : index + 1}
                    </span>
                    <span>
                      {label}
                      {isDone && <span className="sr-only">, {labels.done}</span>}
                    </span>
                  </>
                );
                return (
                  <li
                    key={label}
                    aria-current={isHere ? "step" : undefined}
                    className={cn(
                      "flex items-center whitespace-nowrap not-last:after:mx-3 not-last:after:w-4 not-last:after:border-border not-last:after:border-t",
                      isHere ? "font-semibold text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {isDone && href ? (
                      <a
                        href={href}
                        className={cn(
                          "flex min-h-6 items-center gap-2 underline-offset-4 hover:text-foreground hover:underline",
                          focus,
                        )}
                      >
                        {inside}
                      </a>
                    ) : (
                      <span className="flex min-h-6 items-center gap-2">{inside}</span>
                    )}
                  </li>
                );
              })}
            </ol>
            <p className={cn("min-w-0 text-center text-xs/4", lineAt)}>
              {isOver ? (
                <span className="font-semibold text-sm">{labels.finished}</span>
              ) : (
                <>
                  <span className="block text-muted-foreground">{labels.position(at, count)}</span>{" "}
                  <span className="block font-semibold text-sm">{steps[at - 1]?.label}</span>
                </>
              )}
            </p>
          </>
        )}
        {(help || leave) && (
          // The edge of the last sign, and not of its button, is in line with the page.
          <div className="ms-auto flex grow justify-end *:last:-me-2.5 @[44rem]/bar:flex-[1_1_0] @[44rem]/bar:gap-1">
            {help && (
              <a href={help.href} className={cn(buttonVariants({ variant: "ghost" }), tool)}>
                {/* A page or a mail isn't a telephone, and on a phone the sign is all that is seen. */}
                {help.href.startsWith("tel:") ? (
                  <PhoneIcon aria-hidden="true" />
                ) : (
                  <LifeBuoyIcon aria-hidden="true" />
                )}
                <span className="sr-only">{help.label}: </span>
                {/* A number reads from left to right in every language. */}
                <bdi className={words}>{help.detail}</bdi>
              </a>
            )}
            {leave && (
              <a
                href={leave.href}
                onClick={onLeave}
                className={cn(buttonVariants({ variant: "ghost" }), tool)}
              >
                <XIcon aria-hidden="true" className={sign} />
                <span className={words}>{leave.label}</span>
              </a>
            )}
          </div>
        )}
      </div>
      {count > 0 && (
        // The bar's own lower line is the way that is done. A border, as forced colours take a ground away.
        <span
          aria-hidden="true"
          className="absolute start-0 -bottom-px border-primary border-t-2"
          style={{ width: `${(Math.min(at, count) / count) * 100}%` }}
        />
      )}
    </Navbar>
  );
}

/** A sign alone where room is short, with its words for a screen reader. */
const tool = "min-h-11 min-w-11 px-2.5 text-muted-foreground hover:text-foreground";
