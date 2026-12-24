const lights = [
  { name: "Candle flame", className: "radial-candle-flame" },
  { name: "Ice, from above", className: "radial-ice [--glowyx-gradient-at:50%_0%]" },
  { name: "Petal, from the corner", className: "radial-petal [--glowyx-gradient-at:100%_100%]" },
];

export default function EffectGradientsRadial() {
  return (
    <ul className="grid w-full gap-4 sm:grid-cols-3">
      {lights.map(({ name, className }) => (
        <li
          key={name}
          className={`flex aspect-square items-end rounded-xl p-4 text-neutral-950 text-sm max-sm:aspect-video ${className}`}
        >
          {name}
        </li>
      ))}
    </ul>
  );
}
