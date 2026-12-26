import { FilePreview } from "glowyx-ui";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is an address.
const drawing = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640"><path fill="#c9d6f7" d="M0 0h960v640H0z"/><circle cx="700" cy="170" r="70" fill="#fdf3c8"/><path fill="#8ba0e0" d="M0 360l210-150 190 130 160-90 400 170v220H0z"/><path fill="#33478f" d="M0 430h960v210H0z"/><path fill="#fff" d="M430 420l70-190v190zM512 420V260l60 160z"/><path fill="#d1495b" d="M400 432h200l-34 46H440z"/></svg>`;
const url = `data:image/svg+xml,${encodeURIComponent(drawing)}`;

export default function FilePreviewPicture() {
  return (
    <FilePreview
      file={{ name: "Sail in the harbour.svg", url, size: drawing.length }}
      height={320}
      className="max-w-xl"
    />
  );
}
