"use client";

import { Button, GeneratedImage, GeneratedImageActions, GeneratedImageGroup } from "glowyx-ui";
import { useEffect, useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours come from your server. */
const vase = (wall: string, table: string, pot: string, petal: string, lean: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><path fill="${wall}" d="M0 0h600v600H0z"/><path fill="${table}" d="M0 450h600v150H0z"/><ellipse cx="310" cy="512" rx="130" ry="16" opacity=".18"/><g transform="rotate(${lean} 300 340)" stroke="#4d7a55" stroke-width="9" fill="none" stroke-linecap="round"><path d="M300 350V170M300 330c-20-60-60-80-80-120M300 330c20-60 60-70 90-110"/></g><g transform="rotate(${lean} 300 340)" fill="${petal}"><circle cx="300" cy="150" r="46"/><circle cx="212" cy="200" r="36"/><circle cx="396" cy="210" r="38"/></g><g transform="rotate(${lean} 300 340)" fill="#fff3d6"><circle cx="300" cy="150" r="15"/><circle cx="212" cy="200" r="12"/><circle cx="396" cy="210" r="13"/></g><path fill="${pot}" d="M255 330h90l-10 36c40 22 58 58 48 96-7 32-34 48-83 48s-76-16-83-48c-10-38 8-74 48-96z"/><path fill="#fff" opacity=".25" d="M240 400c-12 26-12 52-4 74 6-26 6-46 4-74z"/></svg>`,
  )}`;

const versions = [
  {
    alt: "White flowers in a blue vase before a sand-coloured wall",
    src: vase("#ead9c0", "#c79a6b", "#3d6196", "#ffffff", 0),
  },
  {
    alt: "Coral flowers in a cream vase before a green wall",
    src: vase("#9db8a2", "#5e4a3c", "#f3e6cf", "#ee7d64", -6),
  },
  {
    alt: "Yellow flowers in a red vase before a pale blue wall",
    src: vase("#c6d8e6", "#f0eadf", "#b8483c", "#f3bd3f", 5),
  },
  {
    alt: "Violet flowers in a black vase before a pink wall",
    src: vase("#eebfb6", "#8c4f57", "#2b2b33", "#8f7bd1", -3),
  },
];

export default function GeneratedImageFourVersions() {
  const [there, setThere] = useState(versions.length);
  const [chosen, setChosen] = useState<string | null>("1");
  const [message, setMessage] = useState("");

  // Your server sends each as soon as it is made. Here a clock does.
  useEffect(() => {
    if (there === versions.length) return;
    const timer = setTimeout(() => setThere(there + 1), 1100);
    return () => clearTimeout(timer);
  }, [there]);

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <GeneratedImageGroup label="Flowers in a vase" value={chosen} onValueChange={setChosen}>
        {versions.map(({ alt, src }, i) => (
          <GeneratedImage
            key={src}
            status={i < there ? "done" : "running"}
            src={src}
            alt={alt}
            value={`${i}`}
          >
            <GeneratedImageActions fileName={`flowers-${i + 1}`} />
          </GeneratedImage>
        ))}
      </GeneratedImageGroup>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          disabled={chosen === null || there < versions.length}
          focusableWhenDisabled
          onClick={() => setMessage(`Version ${Number(chosen) + 1} is on your page.`)}
        >
          Use this one
        </Button>
        <Button
          variant="outline"
          disabled={there < versions.length}
          focusableWhenDisabled
          onClick={() => {
            setMessage("");
            setChosen(null);
            setThere(0);
          }}
        >
          Make four more
        </Button>
        <p role="status" className="text-muted-foreground text-sm">
          {message}
        </p>
      </div>
    </div>
  );
}
