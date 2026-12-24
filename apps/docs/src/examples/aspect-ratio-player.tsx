"use client";

import { AspectRatio, Button } from "glowyx-ui";
import { Play } from "lucide-react";
import { useState } from "react";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is an address.
const poster = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="800" height="450" fill="#1e1b4b"/><path d="M0 330h800v120H0z" fill="#312e81"/><path d="M250 330V170q0-30 30-30h240q30 0 30 30v160z" fill="#6d28d9"/><path d="M290 330V190h220v140z" fill="#ddd6fe"/><circle cx="400" cy="250" r="34" fill="#7c3aed"/></svg>',
)}`;

// Stands in for the page of a video service. Yours goes into src.
const player =
  '<body style="margin:0;display:grid;place-items:center;height:100vh;background:#1e1b4b;color:#fff;font:16px system-ui">The player is here now</body>';

export default function AspectRatioPlayer() {
  const [playing, setPlaying] = useState(false);
  return (
    <AspectRatio className="max-w-lg">
      {playing ? (
        <iframe title="How a kiln is loaded" srcDoc={player} allow="fullscreen" />
      ) : (
        <>
          {/* biome-ignore lint/performance/noImgElement: a framework's image component takes the same props. */}
          <img src={poster} alt="" />
          <Button size="lg" className="place-self-center" onClick={() => setPlaying(true)}>
            <Play aria-hidden="true" />
            Play the film
          </Button>
        </>
      )}
    </AspectRatio>
  );
}
