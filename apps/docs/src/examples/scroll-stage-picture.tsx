import { ScrollBox, ScrollStage } from "glowyx-ui";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is an address.
const hills = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#5b7fb5"/><stop offset=".6" stop-color="#f0b48c"/><stop offset="1" stop-color="#fbe3c0"/></linearGradient></defs><path fill="url(#s)" d="M0 0h960v540H0z"/><circle cx="700" cy="196" r="38" fill="#fff4d8"/><path fill="#8d86ab" d="M0 300 150 190l110 84 150-134 190 170 120-80 240 130v180H0z"/><path fill="#5d6a86" d="M0 372q200-96 420-26t540-30v224H0z"/><path fill="#36495a" d="M0 452q260-90 500-28t460-20v136H0z"/><path fill="#1f2b38" d="M288 350h112v74H288zM276 354l68-46 68 46z"/><path fill="#ffd98a" d="M308 372h22v24h-22zM358 372h22v24h-22z"/><path fill="#263746" d="M0 500q300-52 960-16v56H0z"/></svg>',
)}`;

export default function ScrollStagePicture() {
  return (
    <ScrollBox
      axis="y"
      label="A house in the hills"
      className="h-120 w-full rounded-lg border border-border bg-background"
    >
      <div className="mx-auto max-w-lg px-6">
        <p className="pt-12 pb-10 text-lg">
          The house stands on its own, two hours on foot from the last bus stop.
        </p>
        {/* The words keep their margin, and the picture grows over it to both edges. */}
        <ScrollStage from="small" bleed start="load">
          {/* biome-ignore lint/performance/noImgElement: a framework's image component fits here too. */}
          <img
            src={hills}
            alt="A small house in the hills at dusk, its windows lit"
            className="aspect-video w-full object-cover"
          />
        </ScrollStage>
        <p className="pt-10 pb-48 text-lg">
          There is wood by the door and water in the well. Bring everything else.
        </p>
      </div>
    </ScrollBox>
  );
}
