import { Logo } from "glowyx-ui";

/** The name Tolverby. */
const word =
  "M38 7h11m-5.5 0v14M50 16a5 5 0 1 0 10 0 5 5 0 1 0-10 0M64.5 5v16M68.5 11l4.5 10 4.5-10M80.2 16H90a5 5 0 1 0-1.7 3.75M94.5 11v10m0-5.5a4.5 4.5 0 0 1 5.5-4.3M104 5v16m0-5a5 5 0 1 0 10 0 5 5 0 1 0-10 0M117.5 11l4.5 10m4.5-10-6 13.5";

function Tolverby({ dark = false }) {
  return (
    <svg viewBox="0 0 128 28" aria-hidden="true">
      <ellipse cx="14" cy="22.5" rx="11" ry="4" fill={dark ? "#8fb8ff" : "#24508f"} />
      <ellipse cx="14" cy="13.75" rx="8" ry="3.6" fill={dark ? "#5fd4c4" : "#1c7a6d"} />
      <ellipse cx="14" cy="6.25" rx="5" ry="2.9" fill={dark ? "#ffb36b" : "#c2571b"} />
      <path
        d={word}
        fill="none"
        stroke={dark ? "#f2f5fa" : "#1b2430"}
        strokeWidth="2.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function LogoInANavbar() {
  return (
    <header className="flex w-full max-w-2xl flex-wrap items-center justify-between gap-x-8 gap-y-2 rounded-lg border border-border px-4 py-3">
      {/* The logo's label is the name of the link. */}
      <a
        href="#home"
        className="flex min-w-0 rounded-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <Logo label="Tolverby" full={<Tolverby />} fullDark={<Tolverby dark />} className="m-1" />
      </a>
      <nav aria-label="Pages">
        <ul className="flex flex-wrap gap-1 text-sm">
          {["Trails", "Huts", "Weather"].map((page) => (
            <li key={page}>
              <a
                href={`#${page.toLowerCase()}`}
                className="block rounded-md px-3 py-1.5 hover:bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                {page}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
