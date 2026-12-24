import { VideoEmbed } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: poster="/lock.jpg". */
const lock = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#9fc3e6"/><stop offset="1" stop-color="#f5e6cf"/></linearGradient></defs><path fill="url(#s)" d="M0 0h960v540H0z"/><path fill="#7c9a63" d="M0 230c200-40 420-20 960-30v340H0z"/><path fill="#5d8fb8" d="M330 220h300l150 320H180z"/><path fill="#8b7d6d" d="M250 250h90l-120 290H60zM620 250h90l190 290H740z"/><path fill="#5b3f2c" d="M322 300l158 34v96L286 392zM638 300l-158 34v96l194-38z"/><path fill="#f7f1e6" d="M200 336l126-30 4 12-126 30zM760 336l-126-30-4 12 126 30z"/><path fill="#c4483d" d="M430 200h100v40l-14 20h-72l-14-20z"/><path fill="#fbf6ee" d="M448 170h64v30h-64z"/></svg>',
)}`;

export default function VideoEmbedVideo() {
  return (
    <VideoEmbed
      // Your video's embed address. This one leads to a page made for examples.
      src="https://example.com/embed/canal-lock"
      title="How a canal lock lifts a boat"
      poster={lock}
      duration={247}
      className="max-w-xl"
    />
  );
}
