import { Alert, AlertTitle, ThemeScope } from "glowyx-ui";

/** What is left of a colour without one kind of cone, by the matrices of Machado and others, 2009. */
const sights = [
  { name: "With all three kinds of cones", matrix: null },
  {
    name: "Without the red ones: protanopia",
    matrix: "0.152 1.053 -0.205 0 0  0.115 0.786 0.099 0 0  -0.004 -0.048 1.052 0 0  0 0 0 1 0",
  },
  {
    name: "Without the green ones: deuteranopia",
    matrix: "0.367 0.861 -0.228 0 0  0.280 0.673 0.047 0 0  -0.012 0.043 0.969 0 0  0 0 0 1 0",
  },
  {
    name: "Without the blue ones: tritanopia",
    matrix: "1.256 -0.077 -0.179 0 0  -0.078 0.931 0.148 0 0  0.005 0.691 0.304 0 0  0 0 0 1 0",
  },
];

const messages = [
  ["success", "Paid"],
  ["error", "Failed"],
  ["warning", "Late"],
  ["info", "Note"],
] as const;

export default function ModeSignalsBeforeAndAfter() {
  return (
    <div className="flex w-full flex-col gap-8">
      <svg aria-hidden="true" className="absolute size-0">
        {sights.map(({ matrix }, index) =>
          matrix ? (
            <filter key={matrix} id={`mode-signals-sight-${index}`}>
              <feColorMatrix values={matrix} />
            </filter>
          ) : null,
        )}
      </svg>
      {sights.map(({ name, matrix }, index) => (
        <div
          key={name}
          className="flex flex-col gap-3"
          style={matrix ? { filter: `url(#mode-signals-sight-${index})` } : undefined}
        >
          <p className="font-medium">{name}</p>
          {[false, true].map((clear) => (
            <ThemeScope
              key={String(clear)}
              signals={clear}
              className="grid grid-cols-2 items-center gap-2 sm:grid-cols-5"
            >
              <p className="col-span-2 text-muted-foreground text-sm sm:col-span-1">
                {clear ? "Clear signals" : "The theme's own"}
              </p>
              {messages.map(([variant, text]) => (
                <Alert key={variant} variant={variant} appearance="solid" size="sm" role="none">
                  <AlertTitle>{text}</AlertTitle>
                </Alert>
              ))}
            </ThemeScope>
          ))}
        </div>
      ))}
    </div>
  );
}
