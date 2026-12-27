import { type CSSProperties, useId } from "react";
import { currency, locale, words } from "@/content/words";
import type { Project } from "@/lib/projects";
import { heightOf, lengthOf, profileOf } from "@/lib/stair";
import { Figure, TALL } from "./figure";

const write = (value: number, unit: string, digits: number) =>
  new Intl.NumberFormat(locale, { style: "unit", unit, maximumFractionDigits: digits }).format(
    value,
  );

/** So wide and so high a drawing gets at most. Below that it is as large as people are on this site. */
const MOST = { length: 700, height: 420 };

/**
 * The last flight of a project's page, down to the foot: the very stair that the page is about, from three numbers in
 * its file, with what one can work out from them.
 */
export function OwnStair({ project: { stair, price } }: { project: Project }) {
  const titleId = useId();
  const height = heightOf(stair);
  const length = lengthOf(stair);
  const scale = Math.min(1, MOST.length / length, MOST.height / height);
  const lead = 60 / scale;
  const head = TALL + 25;
  const facts = [
    [
      words.stair.step,
      words.stair.size(write(stair.rise, "centimeter", 1), write(stair.going, "centimeter", 1)),
    ],
    [words.stair.height, write(height / 100, "meter", 1)],
    [words.stair.length, write(length / 100, "meter", 1)],
    price !== undefined && [
      words.stair.each,
      new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        maximumFractionDigits: 0,
      }).format(price / stair.steps),
    ],
  ].filter((fact): fact is string[] => Boolean(fact));
  return (
    // It counts its steps for the foot of the page. Only the outermost of these elements can: what a container holds is
    // counted for itself.
    <section
      aria-labelledby={titleId}
      className="own-stair"
      style={{ counterIncrement: `steps ${stair.steps} cm ${Math.round(height)}` }}
    >
      <div>
        <div className="own-stair-words">
          <h2 id={titleId} className="font-semibold text-3xl/tight tracking-tight">
            {words.steps(stair.steps)}
          </h2>
          <dl className="mt-4 border-border border-b">
            {facts.map(([term, value]) => (
              <div
                key={term}
                className="flex flex-wrap items-baseline justify-between gap-x-6 border-border border-t py-2.5"
              >
                <dt className="min-w-0 text-muted-foreground text-sm">{term}</dt>
                <dd className="font-[family-name:var(--font-heading)] font-medium tabular-nums">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-muted-foreground text-sm print:hidden">{words.stair.figure}</p>
        </div>
        <div
          aria-hidden="true"
          className="own-stair-body"
          style={{ "--wide": Math.round((lead + length) * scale) } as CSSProperties}
        >
          <svg
            viewBox={`0 0 ${lead + length} ${height + head}`}
            className="rtl:-scale-x-100"
            aria-hidden="true"
          >
            {/* It goes on to the edge of the page, below the first step and out at the foot: where two shapes only meet,
                a light line would stand between them. */}
            <path d={`M-30000 ${head}H${lead + stair.going}v${height * 1.1}H-30000z`} />
            <path d={profileOf(stair)} transform={`translate(${lead} ${head})`} />
            <Figure x={lead / 2} y={head} className="fill-foreground" />
          </svg>
        </div>
      </div>
    </section>
  );
}
