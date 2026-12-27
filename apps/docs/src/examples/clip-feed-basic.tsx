"use client";

import {
  Button,
  ClipFeed,
  ClipFeedActions,
  ClipFeedItem,
  LikeButton,
  useObjectUrl,
} from "glowyx-ui";
import { ShareIcon } from "lucide-react";
import { useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours is a file: poster="/fog.jpg". */
const draw = (from: string, to: string, shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280" viewBox="0 0 360 640"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><path fill="url(#a)" d="M0 0h360v640H0z"/>${shapes}</svg>`,
  )}`;

const clips = [
  {
    id: "fog",
    title: "Fog comes in over the pier",
    by: "Harbour office",
    likes: 1240,
    poster: draw(
      "#5d7396",
      "#c9b8b4",
      '<path fill="#8f9fb8" d="M0 330q90-50 180-14t180-30v354H0z"/><path fill="#3c4d6c" d="M0 440h360v200H0z"/><path fill="#22304a" d="M206 300h10v170h-10zM150 392h170v12H150zM168 404h9v110h-9zM232 404h9v120h-9zM296 404h9v134h-9z"/><circle cx="211" cy="288" r="58" fill="#ffe6b0" opacity=".28"/><circle cx="211" cy="288" r="30" fill="#ffe6b0" opacity=".5"/><path fill="#22304a" d="M196 268h30l-5-14h-20z"/><circle cx="211" cy="284" r="13" fill="#fff4d6"/><g fill="#eef0f4"><path opacity=".5" d="M-20 372q100-34 210-6t190-16v50q-120 20-210 4t-190 14z"/><path opacity=".65" d="M-20 452q120-30 200-2t200-14v64q-130 14-210 0t-190 10z"/><path opacity=".35" d="M-20 212q140 28 230 0t170 8v34q-100-14-190 4t-210-10z"/></g>',
    ),
  },
  {
    id: "rope",
    title: "Coil a rope so that it never tangles",
    by: "Sailing school",
    likes: 386,
    poster: draw(
      "#8a5f3f",
      "#6a4329",
      '<path stroke="#4f301c" stroke-width="3" d="M0 96h360M0 212h360M0 328h360M0 444h360M0 560h360"/><g fill="none" stroke-linecap="round"><g stroke="#3a2413" stroke-width="30" opacity=".35"><circle cx="186" cy="306" r="112"/></g><g stroke="#e9d3a4" stroke-width="23"><circle cx="180" cy="294" r="112"/><circle cx="180" cy="294" r="84"/><circle cx="180" cy="294" r="56"/><circle cx="180" cy="294" r="28"/><path d="M292 296q6 130-80 180t-250 52"/></g><g stroke="#b7955c" stroke-width="3" stroke-dasharray="3 15"><circle cx="180" cy="294" r="112"/><circle cx="180" cy="294" r="84"/><circle cx="180" cy="294" r="56"/><circle cx="180" cy="294" r="28"/><path d="M292 296q6 130-80 180t-250 52"/></g></g><circle cx="180" cy="294" r="14" fill="#e9d3a4"/>',
    ),
  },
  {
    id: "ferry",
    title: "The last ferry of the day",
    by: "Harbour office",
    likes: 72,
    poster: draw(
      "#101a3a",
      "#46407a",
      '<g fill="#fff"><circle cx="58" cy="82" r="2"/><circle cx="132" cy="44" r="1.5"/><circle cx="302" cy="112" r="2"/><circle cx="236" cy="70" r="1.5"/><circle cx="92" cy="166" r="1.5"/></g><circle cx="280" cy="176" r="26" fill="#ffe9c4"/><path fill="#182250" d="M0 372h360v268H0z"/><path fill="#f3efe6" d="M70 306h196v34H70zM104 274h124v32H104z"/><path fill="#d9573f" d="M42 340h270l-34 42H76zM150 238h32v36h-32z"/><g fill="#ffcf6b"><path d="M84 315h16v14H84zM112 315h16v14h-16zM140 315h16v14h-16zM168 315h16v14h-16zM196 315h16v14h-16zM224 315h16v14h-16zM118 283h14v13h-14zM146 283h14v13h-14zM174 283h14v13h-14zM202 283h14v13h-14z"/><path opacity=".55" d="M84 396h70v5H84zM170 408h84v5h-84zM108 424h60v5h-60zM196 440h46v5h-46z"/></g>',
    ),
  },
];

/** Twelve seconds of the sea under still pictures, made here so that nothing has to be loaded. Yours are films: src="/fog.mp4". */
function makeSound() {
  const samples = Uint8Array.from(
    { length: 96_000 },
    (_, i) => 128 + (Math.random() - 0.5) * (24 + 20 * Math.sin(i / 9000)),
  );
  const { length } = samples;
  const head = ["RIFF", Uint32Array.of(36 + length), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return new Blob([...head, ...format, "data", Uint32Array.of(length), samples], {
    type: "audio/wav",
  });
}

export default function ClipFeedBasic() {
  const [sound] = useState(makeSound);
  const src = useObjectUrl(sound);

  return (
    <ClipFeed label="Clips from the harbour" className="h-[40rem]">
      {clips.map(({ id, title, by, likes, poster }) => (
        <ClipFeedItem key={id} value={id} label={title} src={src} poster={poster}>
          <p className="font-semibold">{by}</p>
          <p>{title}</p>
          <ClipFeedActions>
            <LikeButton size="lg" defaultCount={likes} />
            <Button variant="ghost" size="icon-lg" aria-label="Share">
              <ShareIcon />
            </Button>
          </ClipFeedActions>
        </ClipFeedItem>
      ))}
    </ClipFeed>
  );
}
