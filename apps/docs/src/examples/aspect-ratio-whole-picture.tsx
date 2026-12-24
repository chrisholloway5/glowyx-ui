import { AspectRatio } from "glowyx-ui";

const vase = (width: number, height: number, color: string) =>
  // A drawing in the page's own code, so that nothing has to be loaded here. Yours is an address.
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M36 4h28v14q0 10 14 24 14 16 4 38-6 16-20 16H38q-14 0-20-16-10-22 4-38 14-14 14-24z" fill="${color}"/></svg>`,
  )}`;

const vases = [
  { name: "Tall vase", src: vase(160, 420, "#4f46e5") },
  { name: "Round vase", src: vase(400, 360, "#0f766e") },
  { name: "Low bowl", src: vase(480, 180, "#c2410c") },
];

export default function AspectRatioWholePicture() {
  return (
    <ul className="grid w-full max-w-xl grid-cols-2 gap-4 sm:grid-cols-3">
      {vases.map(({ name, src }) => (
        <li key={name} className="flex flex-col gap-2 text-sm">
          <AspectRatio ratio="square" fit="contain">
            {/* biome-ignore lint/performance/noImgElement: a framework's image component takes the same props. */}
            <img src={src} alt="" className="p-4" />
          </AspectRatio>
          {name}
        </li>
      ))}
    </ul>
  );
}
