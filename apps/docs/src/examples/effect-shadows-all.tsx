const rows = [
  {
    name: "soft",
    looks: "Haze in the morning",
    classes: [
      "shadow-soft-1",
      "shadow-soft-2",
      "shadow-soft-3",
      "shadow-soft-4",
      "shadow-soft-5",
      "shadow-soft-6",
    ],
  },
  {
    name: "crisp",
    looks: "Clear, with a fine line round it",
    classes: [
      "shadow-crisp-1",
      "shadow-crisp-2",
      "shadow-crisp-3",
      "shadow-crisp-4",
      "shadow-crisp-5",
      "shadow-crisp-6",
    ],
  },
  {
    name: "quiet",
    looks: "Hardly there",
    classes: [
      "shadow-quiet-1",
      "shadow-quiet-2",
      "shadow-quiet-3",
      "shadow-quiet-4",
      "shadow-quiet-5",
      "shadow-quiet-6",
    ],
  },
  {
    name: "deep",
    looks: "Noon, in three layers",
    classes: [
      "shadow-deep-1",
      "shadow-deep-2",
      "shadow-deep-3",
      "shadow-deep-4",
      "shadow-deep-5",
      "shadow-deep-6",
    ],
  },
  {
    name: "tinted",
    looks: "In the main colour",
    classes: [
      "shadow-tinted-1",
      "shadow-tinted-2",
      "shadow-tinted-3",
      "shadow-tinted-4",
      "shadow-tinted-5",
      "shadow-tinted-6",
    ],
  },
  {
    name: "long",
    looks: "Evening sun, towards the end of the line",
    classes: [
      "shadow-long-1",
      "shadow-long-2",
      "shadow-long-3",
      "shadow-long-4",
      "shadow-long-5",
      "shadow-long-6",
    ],
  },
  {
    name: "hard",
    looks: "Cut paper",
    classes: [
      "shadow-hard-1",
      "shadow-hard-2",
      "shadow-hard-3",
      "shadow-hard-4",
      "shadow-hard-5",
      "shadow-hard-6",
    ],
  },
  {
    name: "lifted",
    looks: "Only below",
    classes: [
      "shadow-lifted-1",
      "shadow-lifted-2",
      "shadow-lifted-3",
      "shadow-lifted-4",
      "shadow-lifted-5",
      "shadow-lifted-6",
    ],
  },
];

export default function EffectShadowsAll() {
  return (
    <dl className="flex w-full flex-col gap-12">
      {rows.map(({ name, looks, classes }) => (
        <div key={name} className="flex flex-col gap-4">
          <dt className="text-sm">
            <span className="font-medium">{name}</span>{" "}
            <span className="text-muted-foreground">{looks}</span>
          </dt>
          <dd className="grid grid-cols-3 gap-x-6 gap-y-10 pb-6 sm:grid-cols-6">
            {classes.map((shadow, step) => (
              <span
                key={shadow}
                className={`flex h-16 items-center justify-center rounded-lg border border-border/60 bg-card text-card-foreground text-sm ${shadow}`}
              >
                {step + 1}
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
