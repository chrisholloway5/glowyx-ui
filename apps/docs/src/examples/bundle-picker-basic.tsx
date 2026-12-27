"use client";

import { BundlePicker, BundlePickerItem, BundlePickerTotal } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: image="/camera.jpg". */
const picture = (shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><path fill="#e4e8ee" d="M0 0h160v160H0z"/>${shapes}</svg>`)}`;

const camera = picture(
  '<rect x="32" y="54" width="96" height="62" rx="9" fill="#39424f"/><path fill="#39424f" d="M64 54l6-11h22l6 11z"/><circle cx="81" cy="85" r="21" fill="#7f8b9c"/><circle cx="81" cy="85" r="13" fill="#1f262f"/><circle cx="116" cy="65" r="4" fill="#e9785a"/>',
);
const card = picture(
  '<path fill="#4d6fae" d="M56 44h36l16 16v56a4 4 0 0 1-4 4H56a4 4 0 0 1-4-4V48a4 4 0 0 1 4-4z"/><path fill="#d9dfe8" d="M62 50h5v14h-5zm9 0h5v14h-5zm9 0h5v14h-5z"/><path fill="#fff" d="M60 78h40v32H60z"/>',
);
const bag = picture(
  '<path fill="none" stroke="#7a5a43" stroke-width="5" d="M56 70c0-44 48-44 48 0"/><rect x="36" y="66" width="88" height="56" rx="9" fill="#a67a5b"/><path fill="#8c6349" d="M36 75a9 9 0 0 1 9-9h70a9 9 0 0 1 9 9v13H36z"/><rect x="73" y="82" width="14" height="13" rx="2" fill="#e6c77d"/>',
);

export default function BundlePickerBasic() {
  return (
    <BundlePicker
      className="w-full max-w-3xl"
      currency="EUR"
      locale="en-IE"
      defaultValue={["memory-card"]}
    >
      <BundlePickerItem
        value="camera"
        name="Compact camera"
        price="389.00"
        image={camera}
        required
      />
      <BundlePickerItem
        value="memory-card"
        name="Memory card, 128 GB"
        price="24.00"
        image={card}
        href="#memory-card"
      />
      <BundlePickerItem
        value="bag"
        name="Shoulder bag"
        price="36.00"
        was="42.00"
        image={bag}
        href="#shoulder-bag"
      />
      <BundlePickerTotal
        onAdd={async (ids) => {
          // Send the ids to your cart here.
          await new Promise((resolve) => setTimeout(resolve, 600));
          return ids;
        }}
      />
    </BundlePicker>
  );
}
