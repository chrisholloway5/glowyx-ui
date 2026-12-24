import { Image, Sidenote, SidenoteArea } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/lamp.jpg". */
const lamp = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#1d2547"/><stop offset="1" stop-color="#d98a6a"/></linearGradient><radialGradient id="g"><stop stop-color="#ffe9b0"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></radialGradient></defs><path fill="url(#s)" d="M0 0h480v360H0z"/><path fill="#16283d" d="M0 270c120-14 300 10 480-8v98H0z"/><circle cx="300" cy="112" r="96" fill="url(#g)"/><path fill="#efe6da" d="M280 134h40l12 142h-64z"/><path fill="#b4483b" d="M276 176h48l4 34h-56z"/><path fill="#2a2230" d="M276 126h48v10h-48zM284 92l16-16 16 16z"/><path fill="#fff3cf" d="M286 92h28v34h-28z"/><path fill="#0f1c2c" d="M220 278c30-12 130-12 170 4v14H220z"/></svg>',
)}`;

export default function SidenotePicture() {
  return (
    <SidenoteArea className="space-y-4 leading-7">
      <Sidenote mark="none" narrow="inline" label="Picture" render={<div />}>
        <Image
          src={lamp}
          alt="A small lighthouse with a red band, its lamp lit at dusk"
          ratio={4 / 3}
        />
        <p className="mt-2">The lamp on Tern Rock, lit by hand until 1988.</p>
      </Sidenote>
      <p>
        For ninety years somebody rowed out to Tern Rock every evening to light the lamp, and rowed
        out again at dawn to put it out. The log books name fourteen keepers. Three of them were
        sisters.
      </p>
      <p>
        When the cable came, the last keeper asked to keep the key. She still goes out on calm days,
        sweeps the stairs and writes down the birds.
      </p>
    </SidenoteArea>
  );
}
