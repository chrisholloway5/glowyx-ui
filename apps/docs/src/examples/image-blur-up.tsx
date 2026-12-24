"use client";

import { Button, Image } from "glowyx-ui";
import { useState } from "react";

const picture = (drawing: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600">${drawing}</svg>`,
  )}`;

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/dunes.jpg". */
const dunes = picture(
  '<path fill="#f4c9a0" d="M0 0h900v600H0z"/><circle cx="640" cy="170" r="62" fill="#fff0cf"/><path fill="#dc9164" d="M0 330c180-90 330-60 470 10s290 60 430-30v290H0z"/><path fill="#b9633f" d="M0 430c150-20 260-110 400-90 40 70 60 170 20 260H0z"/><path fill="#8c4630" d="M900 400c-190-10-330 70-480 200h480z"/>',
);

/** Four colours in place of a few hundred bytes of JPEG, which your server makes from the photo. */
const preview = picture(
  '<path fill="#f4c9a0" d="M0 0h900v300H0z"/><path fill="#fff0cf" d="M560 90h160v160H560z"/><path fill="#d2855a" d="M0 300h900v300H0z"/><path fill="#8c4630" d="M480 450h420v150H480z"/>',
);

export default function ImageBlurUp() {
  // The browser leaves a lazy picture that isn't displayed alone. This is only here to show the wait.
  const [held, setHeld] = useState(true);

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4">
      <Image
        src={dunes}
        alt="Red dunes under a low sun"
        ratio={3 / 2}
        placeholder={{ src: preview }}
        imageClassName={held ? "hidden" : undefined}
      />
      <Button variant="outline" size="sm" disabled={!held} onClick={() => setHeld(false)}>
        Let the photo arrive
      </Button>
    </div>
  );
}
