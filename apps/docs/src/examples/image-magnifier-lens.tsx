import { ImageMagnifier } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a photo: src="/wool.jpg". */
const wool = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><defs><pattern id="w" width="24" height="24" patternUnits="userSpaceOnUse"><path fill="#27407a" d="M0 0h24v24H0z"/><path stroke="#5d7fc4" stroke-width="5" stroke-linecap="round" d="M3 9l6-6M9 15l6-6M15 21l6-6M-3 15l6-6M21 3l6-6"/><path stroke="#c9d6f2" stroke-width="1.4" stroke-linecap="round" d="M4 8l4-4M10 14l4-4M16 20l4-4"/><path stroke="#16264d" stroke-width="2" d="M0 24L24 0M-6 6L6-6M18 30l12-12"/></pattern><linearGradient id="s" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".25"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient></defs><path fill="url(#w)" d="M0 0h1200v800H0z"/><g fill="#d9774f" opacity=".85"><path d="M0 250h1200v18H0zM0 300h1200v6H0zM420 0h18v800h-18zM470 0h6v800h-6z"/></g><g fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1.5"><path d="M0 256l1200 0M0 262h1200M426 0v800M432 0v800"/></g><path fill="url(#s)" d="M0 0h1200v800H0z"/><path fill="none" stroke="#f3d9b0" stroke-width="5" stroke-dasharray="20 12" stroke-linecap="round" d="M880 0q-60 380 40 800"/><path fill="none" stroke="#0e1a38" stroke-opacity=".5" stroke-width="5" d="M894 0q-60 380 40 800"/></svg>`,
)}`;

export default function ImageMagnifierLens() {
  return (
    <ImageMagnifier
      src={wool}
      alt="Blue twill with a fine orange check and a light seam"
      width={1200}
      height={800}
      className="max-w-md"
    />
  );
}
