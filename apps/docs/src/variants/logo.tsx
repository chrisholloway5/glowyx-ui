import { Logo } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type logo from "../content/items/logo.ts";

/** The name Tolverby. */
const word =
  "M38 7h11m-5.5 0v14M50 16a5 5 0 1 0 10 0 5 5 0 1 0-10 0M64.5 5v16M68.5 11l4.5 10 4.5-10M80.2 16H90a5 5 0 1 0-1.7 3.75M94.5 11v10m0-5.5a4.5 4.5 0 0 1 5.5-4.3M104 5v16m0-5a5 5 0 1 0 10 0 5 5 0 1 0-10 0M117.5 11l4.5 10m4.5-10-6 13.5";

function Tolverby({ dark = false, signOnly = false }) {
  return (
    <svg viewBox={signOnly ? "0 0 28 28" : "0 0 128 28"} aria-hidden="true">
      <ellipse cx="14" cy="22.5" rx="11" ry="4" fill={dark ? "#8fb8ff" : "#24508f"} />
      <ellipse cx="14" cy="13.75" rx="8" ry="3.6" fill={dark ? "#5fd4c4" : "#1c7a6d"} />
      <ellipse cx="14" cy="6.25" rx="5" ry="2.9" fill={dark ? "#ffb36b" : "#c2571b"} />
      {!signOnly && (
        <path
          d={word}
          fill="none"
          stroke={dark ? "#f2f5fa" : "#1b2430"}
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export default function LogoVariant(props: CombinationOf<typeof logo>) {
  const drawing = (
    <Logo
      label="Tolverby"
      full={<Tolverby />}
      fullDark={<Tolverby dark />}
      sign={<Tolverby signOnly />}
      signDark={<Tolverby signOnly dark />}
      {...props}
    />
  );
  // A coloured one stands on the ground it is made for.
  return props.ink === "current" ? (
    drawing
  ) : (
    <div className={props.ground === "dark" ? "bg-[oklch(0.18_0.01_265)]" : "bg-[white]"}>
      {drawing}
    </div>
  );
}
