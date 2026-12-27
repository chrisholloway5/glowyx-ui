import { cn } from "cn";
import {
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { pageOfProject } from "@/content/site";
import { locale, words } from "@/content/words";
import type { Project } from "@/lib/projects";
import { heightOf, lengthOf, profileOf } from "@/lib/stair";
import { Figure, TALL } from "./figure";

export interface AllStairsProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  projects: readonly Project[];
}

/** So many can be told apart in one drawing. */
const MOST = 12;
/** The flat ground before the first step and between two stairs, in centimetres. */
const LEAD = 260;
const BETWEEN = 170;

/**
 * All stairs in one drawing, as large as they are beside each other: the highest one is the ground on which the others
 * stand. It is worked out from three numbers in the file of each project.
 */
export function AllStairs({
  projects,
  title = projects.length > MOST ? words.scale.some(MOST) : words.scale.title,
  description = words.scale.description,
  ...props
}: AllStairsProps) {
  const [highest, ...others] = [...projects]
    .sort((a, b) => heightOf(b.stair) - heightOf(a.stair))
    .slice(0, MOST);
  // One alone is large on its own page.
  if (!highest || others.length === 0) return null;
  let edge = LEAD / 2;
  const placed = others.map((project) => {
    const from = edge;
    edge += lengthOf(project.stair) + BETWEEN;
    return { project, from };
  });
  const height = heightOf(highest.stair);
  const wide = Math.max(LEAD + lengthOf(highest.stair) + LEAD / 2, edge);
  const high = height + TALL + 30;
  const metres = new Intl.NumberFormat(locale, {
    style: "unit",
    unit: "meter",
    maximumFractionDigits: 1,
  });
  const place = (left: number, bottom: number) => ({
    insetInlineStart: `${((left / wide) * 100).toFixed(2)}%`,
    bottom: `${((bottom / high) * 100).toFixed(2)}%`,
  });
  return (
    <Section {...props}>
      <SectionHeader>
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      {/* All that it shows stands in the list below. */}
      <div aria-hidden="true" className="relative mt-4">
        <svg
          viewBox={`0 0 ${wide} ${high}`}
          className="block w-full rtl:-scale-x-100"
          aria-hidden="true"
        >
          <g className="fill-[color-mix(in_oklab,var(--foreground)_15%,var(--background))]">
            <path d={profileOf(highest.stair)} transform={`translate(${LEAD} ${high - height})`} />
            <path d={`M0 ${high - height}h${LEAD + highest.stair.going}v${height}H0z`} />
          </g>
          <Figure x={LEAD / 2} y={high - height} className="fill-foreground" />
          <g className="fill-(--lime)">
            {placed.map(({ project, from }) => (
              <path
                key={project.id}
                d={profileOf(project.stair)}
                transform={`translate(${from} ${high - heightOf(project.stair)})`}
              />
            ))}
          </g>
        </svg>
        <span className={cn(number, "translate-y-1/2")} style={place(LEAD + 260, height * 0.8)}>
          1
        </span>
        {placed.map(({ project, from }, at) => (
          <span
            key={project.id}
            className={number}
            style={place(from + 25, heightOf(project.stair))}
          >
            {at + 2}
          </span>
        ))}
      </div>
      <ol className="m-0 grid list-none grid-cols-1 gap-x-8 border-foreground border-t p-0 @3xl:grid-cols-2">
        {[highest, ...others].map((project, at) => (
          <li
            key={project.id}
            className="min-w-0 border-border border-b font-[family-name:var(--font-heading)]"
          >
            <a
              href={pageOfProject(project).href}
              className="group/row grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-baseline gap-x-3 py-4 outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px)"
            >
              <span aria-hidden="true" className="font-semibold text-sm tabular-nums">
                {at + 1}
              </span>
              <span className="wrap-anywhere min-w-0 font-semibold text-lg/6 underline-offset-4 group-hover/row:underline">
                {project.name}
              </span>
              <span className="text-end text-muted-foreground text-sm tabular-nums">
                {words.steps(project.stair.steps)}, {metres.format(heightOf(project.stair) / 100)}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </Section>
  );
}

/** Small letters that stay as large as they are, however small the drawing gets. */
const number = "absolute font-semibold text-xs/4 tabular-nums sm:text-sm/5";
