// A drawing in the page's own code, so that nothing has to be loaded here.
const lake = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#312e81"/><stop offset=".55" stop-color="#a78bfa"/><stop offset="1" stop-color="#fde68a"/></linearGradient></defs><rect width="900" height="600" fill="url(#s)"/><circle cx="640" cy="290" r="44" fill="#fff7d6"/><path d="M0 360 170 190l120 130 130-170 220 210 110-90 150 90v240H0z" fill="#4c1d95"/><path d="M0 390h900v210H0z" fill="#3b2a80"/><path d="M560 410h160M520 440h240M590 475h110" stroke="#fde68a" stroke-width="6" stroke-linecap="round" opacity=".7"/></svg>',
)}`;

const tints = [
  {
    name: "card",
    looks: "Follows the theme",
    classes: ["glass-thin-card", "glass-medium-card", "glass-thick-card"],
  },
  {
    name: "primary",
    looks: "The theme, with a little of its main colour",
    classes: ["glass-thin-primary", "glass-medium-primary", "glass-thick-primary"],
  },
  {
    name: "dark",
    looks: "Dark in both modes",
    classes: ["glass-thin-dark", "glass-medium-dark", "glass-thick-dark"],
  },
  {
    name: "light",
    looks: "Light in both modes",
    classes: ["glass-thin-light", "glass-medium-light", "glass-thick-light"],
  },
];

export default function EffectGlassAll() {
  return (
    <div
      className="flex w-full flex-col gap-4 rounded-xl bg-center bg-cover p-4 sm:p-6"
      style={{ backgroundImage: `url("${lake}")` }}
    >
      {tints.map(({ name, looks, classes }) => (
        <ul key={name} aria-label={looks} className="grid gap-4 sm:grid-cols-3">
          {classes.map((glass) => (
            <li key={glass} className={`rounded-lg p-4 text-sm ${glass}`}>
              {glass.replace("glass-", "")}
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
