import { cn } from "cn";
import type { CSSProperties, ReactNode } from "react";
import { colourOf, type Ground } from "./ground";

/** How deep a step is, in hundredths of the title's room: the same as --tread in app/globals.css. */
const TREAD = 7;

/** About how wide a text is in the weight of the titles, in em. */
const widthOf = (text: string) =>
  Array.from(text).reduce((sum, sign) => {
    if (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af]/.test(sign)) return sum + 1;
    if (/[ iIjltfr.,:;'’!|()-]/.test(sign)) return sum + 0.3;
    return sum + (/[mwMW@%]/.test(sign) ? 0.88 : 0.57);
  }, 0);

/**
 * Cuts a title into the lines that stand on the steps: where it has a |, or else into two to four that are about as
 * long as each other.
 */
export function linesOf(title: string): string[] {
  if (title.includes("|")) return title.split("|").map((line) => line.trim());
  const words = title.split(/\s+/);
  const whole = widthOf(title);
  const count = Math.max(
    Math.min(2, words.length),
    Math.min(4, words.length, Math.round(whole / 6.5)),
  );
  const lines = [""];
  for (const word of words) {
    const line = lines.at(-1) ?? "";
    const isFull = line !== "" && widthOf(`${line} ${word}`) > (whole / count) * 1.18;
    if (isFull && lines.length < count) lines.push(word);
    else lines[lines.length - 1] = line ? `${line} ${word}` : word;
  }
  return lines;
}

export interface StairTitleProps {
  /** A | begins a new step. Without one the title is cut by itself. */
  title: string;
  level?: 1 | 2;
  id?: string;
  /** The ground of what comes next, which reaches up to the steps. */
  below: Ground;
  /** For a few short words: on a wide page they fill it, each beside the last one, and the full stop comes down. */
  spread?: boolean;
  /** Stands in the air over the last steps, on a wide page. With one or two steps there is no air, so then below them. */
  children?: ReactNode;
  className?: string;
}

/** A title that goes down a stair. It counts its steps for the foot of the page, as every flight does. */
export function StairTitle({
  title,
  level = 1,
  id,
  below,
  spread = false,
  children,
  className,
}: StairTitleProps) {
  const lines = linesOf(title);
  const Title = `h${level}` as "h1";
  // Each line begins a tread further in than the one before.
  const room = Math.min(...lines.map((line, at) => (97 - at * TREAD) / widthOf(line)));
  const widest = Math.max(...title.replaceAll("|", " ").split(/\s+/).map(widthOf));
  const whole = lines.reduce((sum, line) => sum + widthOf(line) + 0.2, 0);
  const style = {
    "--lines": lines.length,
    "--below": colourOf[below],
    "--whole": (whole * 1.02).toFixed(2),
    // As large as the longest line may be, and never so large that a word breaks.
    "--size": `clamp(1.5rem, min(${room.toFixed(2)}cqi, ${(88 / widest).toFixed(2)}cqi), 6.5rem)`,
    counterIncrement: `steps ${lines.length} cm ${lines.length * 17}`,
  } as CSSProperties;
  const [stop] = spread ? (/[.!]$/.exec(lines.at(-1) ?? "") ?? []) : [];
  const hasStop = stop === ".";
  return (
    <div
      className={cn("@container relative", className)}
      data-high={lines.length > 2 ? "" : undefined}
      style={style}
    >
      <Title id={id} className="stair-title" data-spread={spread ? "" : undefined}>
        {lines.map((line, at) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: a line has no other name, and never moves
            key={at}
            className="stair-line"
            style={{ "--line": at + 1 } as CSSProperties}
          >
            <span className="wrap-anywhere" data-line={below === "ink" ? line : undefined}>
              {hasStop && at === lines.length - 1 ? (
                <>
                  {line.slice(0, -1)}
                  <span className="sr-only">.</span>
                  <i aria-hidden="true" className="stair-stop" />
                </>
              ) : (
                line
              )}
              {/* Read from end to end it is one sentence. */}
              {at < lines.length - 1 && " "}
            </span>
            {hasStop && at > 0 && (
              <span aria-hidden="true" className="stair-ball">
                <i />
              </span>
            )}
          </span>
        ))}
      </Title>
      {children}
    </div>
  );
}
