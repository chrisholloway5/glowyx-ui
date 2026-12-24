import { Image } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/lighthouse.jpg". */
const lighthouse = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#33507f"/><stop offset=".6" stop-color="#e59a7c"/><stop offset="1" stop-color="#f6d3a4"/></linearGradient></defs><path fill="url(#s)" d="M0 0h960v540H0z"/><circle cx="300" cy="350" r="44" fill="#fff1cf"/><path fill="#3b5a86" d="M0 372h960v168H0z"/><path fill="#f3c29c" opacity=".55" d="M250 384h100v6H250zM230 404h140v6H230zM262 426h76v6h-76z"/><path fill="#22324f" d="M560 540c20-90 120-130 230-128 80 2 140 30 170 60v68z"/><path fill="#f7f1e6" d="M716 420l14-190h60l14 190z"/><path fill="#c4483d" d="M724 312h72l3 44h-78z"/><path fill="#22324f" d="M720 222h80v12h-80zM736 190h48v32h-48zM732 190l28-24 28 24z"/><path fill="#ffe9a8" d="M744 196h32v22h-32z"/><path fill="#ffe9a8" opacity=".28" d="M744 206L380 130v112z"/></svg>',
)}`;

export default function ImageBasic() {
  return (
    <Image
      src={lighthouse}
      alt="A white lighthouse with a red band on a headland at sunset"
      ratio="video"
      className="max-w-md"
    />
  );
}
