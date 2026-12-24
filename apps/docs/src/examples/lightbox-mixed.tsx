"use client";

import {
  Image,
  Lightbox,
  LightboxContent,
  type LightboxItem,
  LightboxTrigger,
  useObjectUrl,
} from "glowyx-ui";
import { PlayIcon } from "lucide-react";
import { useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours are files. */
const draw = (shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900">${shapes}</svg>`,
  )}`;
const kitchen = draw(
  '<path fill="#f1ece2" d="M0 0h1600v900H0z"/><path fill="#c9ab86" d="M0 700h1600v200H0z"/><path fill="#4f7168" d="M120 420h820v290H120z"/><path fill="#2f4741" d="M100 396h860v30H100z"/><path fill="#5d8278" d="M140 450h180v240H140zM340 450h180v240H340zM540 450h180v240H540zM740 450h180v240H740z"/><path fill="#fbf9f4" d="M1080 130h360v400h-360z"/><path fill="#bcd6e6" d="M1104 154h150v352h-150zM1268 154h150v352h-150z"/><path fill="#d98b4c" d="M480 330a60 60 0 0 1 120 0v66H480z"/><path fill="#8d6b4c" d="M200 230h560v20H200zM250 150h44v80h-44zM330 170h60v60h-60zM620 140h40v90h-40z"/>',
);
const garden = draw(
  '<path fill="#cfe5f3" d="M0 0h1600v900H0z"/><path fill="#8fb573" d="M0 560c420-60 980-60 1600 0v340H0z"/><path fill="#e9dcc3" d="M700 900c20-150 60-240 80-330h50c30 90 90 180 130 330z"/><path fill="#5e4a3c" d="M1236 360h40v270h-40z"/><circle cx="1256" cy="290" r="150" fill="#5b8a4e"/><circle cx="1160" cy="360" r="90" fill="#699a5a"/><path fill="#b4533f" d="M240 330h300v240H240z"/><path fill="#7b352a" d="M210 336l180-130 180 130z"/><path fill="#fff3d0" d="M290 390h70v70h-70zM430 390h60v180h-60z"/>',
);
const door = draw(
  '<path fill="#20304f" d="M0 0h1600v900H0z"/><path fill="#33496f" d="M0 640h1600v260H0z"/><path fill="#c4553f" d="M640 170h320v520H640z"/><path fill="#a34433" d="M680 210h110v190H680zM810 210h110v190H810zM680 440h110v210H680zM810 440h110v210H810z"/><circle cx="930" cy="440" r="14" fill="#f2c14e"/><path fill="#ffe3a0" d="M1040 230h70v90h-70z"/><path fill="#ffe3a0" opacity=".2" d="M1075 280l-260 420h520z"/>',
);

/** Six seconds of birds, made here so that nothing has to be loaded. Yours is a film: src: "/tour.mp4". */
function makeSound() {
  const samples = Uint8Array.from({ length: 48_000 }, (_, i) => {
    const time = i / 8000;
    const call = Math.max(0, Math.sin(time * 5)) ** 8;
    return 128 + 40 * call * Math.sin(time * (14_000 + 3000 * Math.sin(time * 40)));
  });
  const { length } = samples;
  const head = ["RIFF", Uint32Array.of(36 + length), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return new Blob([...head, ...format, "data", Uint32Array.of(length), samples], {
    type: "audio/wav",
  });
}

export default function LightboxMixed() {
  const [sound] = useState(makeSound);
  const size = { width: 1600, height: 900 };
  const items: LightboxItem[] = [
    { src: kitchen, alt: "The kitchen, with green cupboards", ...size },
    {
      type: "video",
      src: useObjectUrl(sound) ?? "",
      poster: door,
      alt: "A walk through the house",
      caption: "A walk through the house, with birdsong from the garden.",
      download: false,
      ...size,
    },
    { src: garden, alt: "The garden, with an apple tree", ...size },
  ];

  return (
    <Lightbox items={items} label="Orchard Cottage">
      <ul className="grid w-full max-w-xl grid-cols-3 gap-3">
        {items.map(({ src, alt, poster }, index) => (
          <li key={alt}>
            <LightboxTrigger index={index} className="relative">
              <Image src={poster ?? src} alt={alt} ratio="video" />
              {poster && (
                <span className="dark absolute inset-0 m-auto grid size-10 place-items-center rounded-full bg-background/70 text-foreground">
                  <PlayIcon aria-hidden="true" className="size-4" />
                </span>
              )}
            </LightboxTrigger>
          </li>
        ))}
      </ul>
      <LightboxContent
        thumbnails="below"
        actions={["slideshow", "zoom", "rotate", "share", "download", "fullscreen"]}
      />
    </Lightbox>
  );
}
