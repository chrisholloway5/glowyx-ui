import { pages, site } from "@/content/site";
import { Bricks } from "./house";

const doors = [
  { ...pages.signIn, text: "You have an account", paint: "oklch(0.47 0.17 278)", number: 1 },
  { ...pages.signUp, text: "You are new here", paint: "oklch(0.5 0.085 165)", number: 2 },
  {
    ...pages.invite,
    title: "Join",
    text: "Somebody invited you",
    paint: "oklch(0.55 0.105 70)",
    number: 3,
  },
];

/** A painted door with its number, its letter flap and its knob. */
function Door({ paint, number }: { paint: string; number: number }) {
  const line = { fill: "none", stroke: "oklch(0 0 0 / 0.28)", strokeWidth: 3 };
  return (
    <svg viewBox="0 0 220 420" aria-hidden="true" className="block w-full">
      <path fill="var(--stone)" d="M0 0h220v420H0z" />
      <path fill="var(--glass)" d="M18 74q92-88 184 0v12H18z" />
      <g stroke="var(--stone)" strokeWidth="5">
        <path d="M110 90V20M110 90 58 28M110 90l52-62M110 90 24 58M110 90l86-32" />
      </g>
      <path fill={paint} d="M18 96h184v324H18z" />
      <g {...line}>
        <path d="M38 118h62v118H38zM120 118h62v118h-62zM38 290h62v108H38zM120 290h62v108h-62z" />
      </g>
      <path fill="var(--brass)" d="M66 254h88v18H66z" />
      <path fill="oklch(0 0 0 / 0.35)" d="M74 261h72v4H74z" />
      <circle cx="186" cy="263" r="8" fill="var(--brass)" />
      <circle cx="110" cy="152" r="21" fill="var(--brass)" />
      <text
        x="110"
        y="161"
        textAnchor="middle"
        fontSize="26"
        fontWeight="800"
        fill="oklch(0.25 0.03 70)"
      >
        {number}
      </text>
    </svg>
  );
}

/** Three doors in one house front: what somebody has come for stands on each. */
export function Terrace() {
  return (
    <div className="flex flex-1 flex-col">
      <div className="border-stone-edge border-b-4 bg-stone px-4 py-8 text-center sm:py-12">
        <h1 className="wrap-anywhere text-balance font-extrabold text-4xl leading-none tracking-tight sm:text-6xl">
          {pages.start.title}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-pretty text-lg text-muted-foreground">
          {site.name} knows, for every door that you share: who has it, since when, and who to ask.
        </p>
      </div>
      <div className="relative isolate flex flex-1 flex-col justify-end pt-10">
        <Bricks />
        <ul className="mx-auto grid w-full max-w-4xl grid-cols-3 gap-3 px-3 sm:gap-14 sm:px-10">
          {doors.map(({ href, title, text, paint, number }) => (
            <li key={href} className="flex min-w-0">
              <a
                href={href}
                className="group flex min-w-0 flex-1 flex-col rounded-xs focus-visible:outline-4 focus-visible:outline-ring focus-visible:outline-offset-4"
              >
                <Door paint={paint} number={number} />
                <span className="-mx-1.5 flex flex-1 flex-col gap-0.5 border-stone-edge border-b-4 bg-stone px-2 py-3 text-center sm:-mx-4">
                  <span className="wrap-anywhere font-bold text-lg underline decoration-transparent decoration-2 underline-offset-4 group-hover:decoration-current sm:text-xl">
                    {title}
                  </span>
                  <span className="wrap-anywhere text-muted-foreground text-sm">{text}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
