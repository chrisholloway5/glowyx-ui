import { ReturnsPicker } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: image: "/shirt.jpg". */
const picture = (ground: string, shape: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><path fill="${ground}" d="M0 0h160v160H0z"/>${shape}</svg>`)}`;
const trousers = picture(
  "#e6e2ec",
  '<path fill="#6d6186" d="M52 26h56l10 108H92L80 62l-12 72H42z"/>',
);
const socks = picture(
  "#ece6dc",
  '<path fill="#a8674f" d="M66 28h34v54l22 26c8 12-6 28-20 20L66 102z"/><path fill="#f3ead9" d="M66 36h34v9H66z"/>',
);
const mug = picture(
  "#e3ebe4",
  '<path fill="none" stroke="#5f8168" stroke-width="10" d="M106 66h10c18 0 18 34 0 34h-10"/><path fill="#5f8168" d="M44 52h64v52c0 10-6 16-16 16H60c-10 0-16-6-16-16z"/>',
);

const items = [
  {
    id: "trousers",
    name: "Cotton trousers",
    image: trousers,
    options: [{ label: "Size", value: "M" }],
    quantity: 1,
    price: "79.00",
    until: "2026-11-30",
    blocked: "The time to return it is over",
  },
  {
    id: "socks",
    name: "Wool socks",
    image: socks,
    quantity: 2,
    returnable: 0,
    price: "12.00",
  },
  {
    id: "mug",
    name: "Mug with your name",
    image: mug,
    quantity: 1,
    price: "18.00",
    blocked: "Made for you, so it can't go back",
  },
];

export default function ReturnsPickerTooLate() {
  return (
    <ReturnsPicker
      items={items}
      currency="EUR"
      locale="en-IE"
      density="compact"
      className="max-w-xl"
      labels={{
        nothing: "Nothing in this order can go back any more. Is something broken? Write to us.",
      }}
    />
  );
}
