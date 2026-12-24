import { AspectRatio } from "glowyx-ui";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is an address.
const street = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#fed7aa"/><path d="M0 160h190v440H0z" fill="#ea580c"/><path d="M190 90h210v510H190z" fill="#fdba74"/><path d="M400 200h180v400H400z" fill="#0e7490"/><path d="M580 120h220v480H580z" fill="#c2410c"/><path d="M40 220h40v60H40zM110 220h40v60h-40zM240 150h40v60h-40zM320 150h40v60h-40zM440 260h40v60h-40zM510 260h40v60h-40zM630 180h40v60h-40zM710 180h40v60h-40z" fill="#fff7ed"/></svg>',
)}`;

export default function AspectRatioCaption() {
  return (
    <AspectRatio
      ratio="photo"
      className="max-w-md rounded-xl"
      render={<a href="#aspect-ratio-caption" id="aspect-ratio-caption" />}
    >
      {/* biome-ignore lint/performance/noImgElement: a framework's image component takes the same props. */}
      <img src={street} alt="" />
      {/* The shade begins above the words, so that they can be read on any picture. */}
      <span className="flex flex-col self-end bg-linear-to-t from-black/80 via-black/60 to-transparent p-5 pt-16 text-white">
        <span className="font-semibold text-lg">A weekend in the old town</span>
        <span className="text-sm">Three walks, none longer than an hour</span>
      </span>
    </AspectRatio>
  );
}
