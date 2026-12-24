// "ink" and "paper" say which text has enough contrast along the whole run. The rest need a panel.
const moods = [
  {
    mood: "day",
    gradients: [
      ["gradient-first-light", "ink"],
      ["gradient-noon", "ink"],
      ["gradient-late-sun", "none"],
      ["gradient-blue-hour", "none"],
      ["gradient-afterglow", "none"],
      ["gradient-small-hours", "paper"],
    ],
  },
  {
    mood: "water",
    gradients: [
      ["gradient-shallows", "ink"],
      ["gradient-deep-sea", "paper"],
      ["gradient-spray", "ink"],
      ["gradient-rock-pool", "none"],
      ["gradient-harbour-oil", "paper"],
      ["gradient-ice", "ink"],
    ],
  },
  {
    mood: "plants",
    gradients: [
      ["gradient-new-leaf", "ink"],
      ["gradient-undergrowth", "paper"],
      ["gradient-olive-grove", "none"],
      ["gradient-moss", "none"],
      ["gradient-petal", "ink"],
      ["gradient-thistle", "none"],
    ],
  },
  {
    mood: "fire",
    gradients: [
      ["gradient-ember", "none"],
      ["gradient-coal", "paper"],
      ["gradient-candle-flame", "ink"],
      ["gradient-flare", "none"],
      ["gradient-brick-kiln", "none"],
      ["gradient-gas-flame", "none"],
    ],
  },
  {
    mood: "earth",
    gradients: [
      ["gradient-dune", "ink"],
      ["gradient-clay-pit", "none"],
      ["gradient-peat", "paper"],
      ["gradient-ochre", "none"],
      ["gradient-slate-cliff", "none"],
      ["gradient-copper-ore", "ink"],
    ],
  },
  {
    mood: "night",
    gradients: [
      ["gradient-city-glow", "none"],
      ["gradient-polar", "none"],
      ["gradient-ultraviolet", "none"],
      ["gradient-moonlit", "none"],
      ["gradient-tunnel", "none"],
      ["gradient-signal-lamps", "none"],
    ],
  },
  {
    mood: "sugar",
    gradients: [
      ["gradient-sherbet", "ink"],
      ["gradient-bubblegum", "ink"],
      ["gradient-mint-cream", "ink"],
      ["gradient-blueberry", "none"],
      ["gradient-marzipan", "ink"],
      ["gradient-sweet-pea", "ink"],
    ],
  },
  {
    mood: "fruit",
    gradients: [
      ["gradient-grapefruit", "ink"],
      ["gradient-lime-zest", "ink"],
      ["gradient-plum", "none"],
      ["gradient-mango", "ink"],
      ["gradient-fig", "none"],
      ["gradient-watermelon", "ink"],
    ],
  },
  {
    mood: "metal",
    gradients: [
      ["gradient-steel", "ink"],
      ["gradient-brass", "none"],
      ["gradient-rose-metal", "ink"],
      ["gradient-gunmetal", "paper"],
      ["gradient-bronze", "none"],
      ["gradient-mercury", "ink"],
    ],
  },
  {
    mood: "glass",
    gradients: [
      ["gradient-prism", "ink"],
      ["gradient-soap-film", "ink"],
      ["gradient-bottle", "none"],
      ["gradient-smoked", "none"],
      ["gradient-opal", "ink"],
      ["gradient-cobalt-glass", "none"],
    ],
  },
  {
    mood: "paper",
    gradients: [
      ["gradient-newsprint-fade", "ink"],
      ["gradient-parchment", "ink"],
      ["gradient-washed-blue", "ink"],
      ["gradient-blotting", "ink"],
      ["gradient-graph", "ink"],
      ["gradient-envelope", "ink"],
    ],
  },
  {
    mood: "bold",
    gradients: [
      ["gradient-two-tone-pop", "none"],
      ["gradient-racing", "ink"],
      ["gradient-club", "none"],
      ["gradient-acid", "ink"],
      ["gradient-deckchair", "ink"],
      ["gradient-loud", "none"],
    ],
  },
];

const texts: Record<string, string> = {
  ink: "text-neutral-950",
  paper: "text-white",
  none: "rounded-sm bg-white px-1.5 text-neutral-950",
};

export default function EffectGradientsAll() {
  return (
    <dl className="flex w-full flex-col gap-6">
      {moods.map(({ mood, gradients }) => (
        <div key={mood} className="flex flex-col gap-2">
          <dt className="font-medium text-sm">{mood}</dt>
          <dd className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {gradients.map(([gradient = "", text = ""]) => (
              <span
                key={gradient}
                className={`flex aspect-video items-end rounded-lg p-2 text-xs ${gradient}`}
              >
                <span className={texts[text]}>{gradient.replace("gradient-", "")}</span>
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
