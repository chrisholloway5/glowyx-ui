import { AspectRatio } from "glowyx-ui";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is an address.
const lake = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#312e81"/><stop offset=".55" stop-color="#a78bfa"/><stop offset="1" stop-color="#fde68a"/></linearGradient></defs><rect width="900" height="600" fill="url(#s)"/><circle cx="640" cy="290" r="44" fill="#fff7d6"/><path d="M0 360 170 190l120 130 130-170 220 210 110-90 150 90v240H0z" fill="#4c1d95"/><path d="M0 390h900v210H0z" fill="#3b2a80"/><path d="M560 410h160M520 440h240M590 475h110" stroke="#fde68a" stroke-width="6" stroke-linecap="round" opacity=".7"/></svg>',
)}`;

export default function AspectRatioBasic() {
  return (
    <AspectRatio ratio="photo" className="max-w-md">
      {/* biome-ignore lint/performance/noImgElement: a framework's image component takes the same props. */}
      <img src={lake} alt="A mountain lake at dawn" />
    </AspectRatio>
  );
}
