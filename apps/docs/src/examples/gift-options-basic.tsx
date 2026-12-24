import { GiftOptions } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are files: "/blanket.jpg". */
const draw = (shape: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><path fill="#dfe5ee" d="M0 0h160v160H0z"/><path fill="#6f86a8" fill-rule="evenodd" d="${shape}"/></svg>`)}`;
const blanket = draw("M30 50h100v18H30zM30 74h100v18H30zM30 98h100v18H30z");
const bag = draw("M44 64h72l8 62H36zM58 64c0-36 44-36 44 0h-8c0-24-28-24-28 0z");

const wraps = [
  { id: "cloth", label: "Linen cloth", price: "6.50", image: blanket },
  { id: "bag", label: "Canvas bag", price: "4.00", image: bag },
  {
    id: "box",
    label: "Gift box",
    price: "9.00",
    disabled: true,
    reason: "Back on 4 January",
  },
];

export default function GiftOptionsBasic() {
  return (
    <GiftOptions
      defaultValue={{ gift: true, hidePrices: true, wrap: "cloth" }}
      wraps={wraps}
      suggestions={["Happy birthday!", "Thank you for everything", "Congratulations!"]}
      currency="EUR"
      locale="en-IE"
      className="max-w-xl"
    />
  );
}
