"use client";

import {
  addressField,
  Button,
  Image,
  Lightbox,
  type LightboxItem,
  LightboxTrigger,
  useAddressState,
} from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are files. */
const draw = (shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">${shapes}</svg>`,
  )}`;

const cakes: LightboxItem[] = [
  {
    src: draw(
      '<path fill="#fbe9e4" d="M0 0h1200v800H0z"/><ellipse cx="600" cy="640" rx="380" ry="56" fill="#fff"/><path fill="#e7a39a" d="M320 400h560v220a280 50 0 0 1-560 0z"/><ellipse cx="600" cy="400" rx="280" ry="50" fill="#f6cbc4"/><g fill="#c4483d"><circle cx="440" cy="380" r="26"/><circle cx="550" cy="366" r="26"/><circle cx="660" cy="366" r="26"/><circle cx="770" cy="380" r="26"/></g>',
    ),
    alt: "A pink cake with four cherries",
    width: 1200,
    height: 800,
    caption: "Third: Ida’s cherry cake",
  },
  {
    src: draw(
      '<path fill="#e6efe4" d="M0 0h1200v800H0z"/><ellipse cx="600" cy="660" rx="380" ry="56" fill="#fff"/><path fill="#6a4632" d="M330 500h540v140a270 46 0 0 1-540 0z"/><ellipse cx="600" cy="500" rx="270" ry="46" fill="#835a42"/><path fill="#6a4632" d="M430 320h340v170a170 34 0 0 1-340 0z"/><ellipse cx="600" cy="320" rx="170" ry="34" fill="#835a42"/><path fill="#f2c14e" d="M600 150l32 66 72 10-52 50 12 72-64-34-64 34 12-72-52-50 72-10z"/>',
    ),
    alt: "A chocolate cake of two tiers with a golden star",
    width: 1200,
    height: 800,
    caption: "First: Noor’s chocolate tower",
  },
  {
    src: draw(
      '<path fill="#e3ecf6" d="M0 0h1200v800H0z"/><ellipse cx="600" cy="640" rx="400" ry="56" fill="#fff"/><path fill="#f7dd8a" d="M300 460h600v150a300 50 0 0 1-600 0z"/><ellipse cx="600" cy="460" rx="300" ry="56" fill="#fdf0c0"/><g fill="#f2b632"><ellipse cx="480" cy="452" rx="60" ry="20"/><ellipse cx="620" cy="440" rx="60" ry="20"/><ellipse cx="740" cy="462" rx="60" ry="20"/></g>',
    ),
    alt: "A flat lemon cake with three slices of lemon",
    width: 1200,
    height: 800,
    caption: "Second: Tom’s lemon cake",
  },
];

/** `?photo=2` shows the second one, and 0 none. */
const fields = { photo: addressField.integer(0) };

export default function LightboxControlled() {
  const [{ photo }, setState] = useAddressState(fields);
  // Opening is a step in the browser's history, so that Back closes it. Moving on is none.
  const show = (next: number) =>
    setState({ photo: next }, { history: photo === 0 ? "push" : "replace" });

  return (
    <Lightbox
      items={cakes}
      label="Cake competition"
      open={photo > 0}
      onOpenChange={(open) => !open && setState({ photo: 0 })}
      index={photo - 1}
      onIndexChange={(index) => show(index + 1)}
    >
      <div className="w-full max-w-md space-y-4">
        <ul className="grid grid-cols-3 gap-3">
          {cakes.map(({ src, alt }, index) => (
            <li key={alt}>
              <LightboxTrigger index={index}>
                <Image src={src} alt={alt} ratio="square" />
              </LightboxTrigger>
            </li>
          ))}
        </ul>
        <Button variant="outline" onClick={() => show(2)}>
          Show the winner
        </Button>
      </div>
    </Lightbox>
  );
}
