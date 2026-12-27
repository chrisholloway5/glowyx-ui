import type { CSSProperties } from "react";
import { pictureOf } from "@/lib/pictures";
import { colourOf, type Ground } from "./ground";
import { PER_CM, Somebody } from "./somebody";

export interface FlightProps {
  /** The ground that ends here, and the one that begins. */
  from: Ground;
  to: Ground;
  steps?: number;
  /** Where its foot is. Two that follow each other turn round, as stairs in a house do. */
  side?: "start" | "end";
  /**
   * Who is on it: a picture of theirs, and on which step they are, counted from the foot. Below 0 they are on the
   * ground, so many steps away from it, but only where the page is wide enough for them. Above the last step they are
   * up where it begins. A person is as high as ten steps.
   */
  who?: readonly Walker[];
}

interface Walker {
  cut: string;
  on: number;
  /** One foot is on this step, and the other on the next one up. */
  walks?: boolean;
  /** They look the other way than they were taken. */
  turned?: boolean;
}

/** How far somebody may reach into the empty end of the part above, in centimetres. */
const REACH = 16;

/** Steps from one part of the page to the next, as large as they are at a pixel to the centimetre. */
export function Flight({ from, to, steps = 9, side = "end", who = [] }: FlightProps) {
  const upOf = ({ on }: Walker) => Math.min(Math.max(0, on), steps) * 17;
  const highest = Math.max(
    0,
    ...who.map((each) => upOf(each) + pictureOf(each.cut).height / PER_CM),
  );
  const air = Math.max(0, Math.round(highest - steps * 17 - REACH));
  // Below the last step it goes on out of the drawing: its lower edge can lie between two lines of the screen.
  let path = "M0 0";
  for (let step = 0; step < steps; step++) path += "h29v17";
  return (
    <div
      aria-hidden="true"
      data-side={side}
      className="flight"
      style={
        {
          "--steps": steps,
          "--air": air,
          "--below": colourOf[to],
          background: colourOf[from],
        } as CSSProperties
      }
    >
      <div className="flight-body">
        <i />
        <svg
          viewBox={`0 0 ${steps * 29} ${steps * 17}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          className={side === "end" ? "rtl:-scale-x-100" : "-scale-x-100 rtl:scale-x-100"}
        >
          <path d={`${path}v17H0z`} />
        </svg>
        <b />
      </div>
      {who.map((each) => {
        const { cut, on, walks = false, turned = false } = each;
        return (
          <Somebody
            key={cut}
            cut={cut}
            at={(on - (walks || on < 0 ? 0 : 0.5)) * 29}
            up={upOf(each)}
            turned={turned !== (side === "start")}
            isBeside={on < 0}
          />
        );
      })}
    </div>
  );
}
