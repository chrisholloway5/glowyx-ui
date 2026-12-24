import { AddOnGroup, AddOnOption, AddOnPicker } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: image="/candle.jpg". */
const picture = (shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><path fill="#e7e1ea" d="M0 0h160v120H0z"/>${shapes}</svg>`)}`;

const card = picture(
  '<path fill="#fff" d="M44 34h72v52H44z"/><path fill="none" stroke="#7d5ba6" stroke-width="3" d="M44 34l36 28 36-28"/>',
);
const candle = picture(
  '<path fill="#f4d9a8" d="M64 52h32v44H64z"/><path fill="#c98b3c" d="M80 22c8 10 8 18 0 22-8-4-8-12 0-22z"/><path stroke="#6b5a48" stroke-width="2" d="M80 42v10"/>',
);
const vase = picture(
  '<path fill="#6f93a8" d="M68 26h24v18c0 8 14 14 14 32s-10 22-26 22-26-4-26-22 14-24 14-32z"/>',
);

export default function AddOnPickerCards() {
  return (
    <AddOnPicker currency="EUR" locale="en-IE" layout="cards" className="max-w-xl">
      <AddOnGroup name="extras" label="Send something with the flowers">
        <AddOnOption
          value="card"
          label="Handwritten card"
          price="2.50"
          detail="We write it for you"
          image={card}
        />
        <AddOnOption
          value="candle"
          label="Beeswax candle"
          price="9.00"
          detail="Burns for 20 hours"
          image={candle}
        />
        <AddOnOption
          value="vase"
          label="Glass vase"
          price="14.00"
          image={vase}
          disabled
          reason="Back in March"
        />
      </AddOnGroup>
    </AddOnPicker>
  );
}
