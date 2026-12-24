"use client";

import { GeneratedImage, GeneratedImageActions } from "glowyx-ui";
import { useEffect, useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours comes from your server: src="/pictures/81.png". */
const boat = (sky: string, glow: string, water: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${glow}"/></linearGradient><linearGradient id="w" x2="0" y2="1"><stop stop-color="${glow}"/><stop offset=".25" stop-color="${water}"/><stop offset="1" stop-color="${sky}"/></linearGradient></defs><path fill="url(#s)" d="M0 0h960v430H0z"/><circle cx="690" cy="300" r="58" fill="#fff6df"/><path fill="${water}" opacity=".55" d="M0 430l150-110 130 80 170-150 190 150 120-70 200 100z"/><path fill="url(#w)" d="M0 430h960v290H0z"/><path fill="#fff6df" opacity=".5" d="M620 452h140v7H620zM596 484h188v7H596zM640 516h100v7H640z"/><path fill="#fff" d="M250 500h330l-60 84H310z"/><path fill="#dfe5ee" d="M415 360l86 140H415z"/><path fill="#fff" d="M415 360v140h-90z"/><path fill="#c3ccda" d="M250 500h330l-25 34H275z"/><path fill="${sky}" opacity=".35" d="M300 592h230v8H300zM330 612h170v7H330z"/></svg>`,
  )}`;

const versions = [
  boat("#33507f", "#f6b48f", "#4a6f9c"),
  boat("#1f3a4d", "#9fd6c8", "#2f7280"),
  boat("#3c2f63", "#f29ab0", "#6a5a9e"),
];

export default function GeneratedImageBasic() {
  const [made, setMade] = useState(0);
  // null while nothing is made.
  const [progress, setProgress] = useState<number | null>(null);

  // Your server tells how far it is. Here a clock does.
  useEffect(() => {
    if (progress === null) return;
    const timer = setTimeout(
      () => {
        if (progress < 100) return setProgress(progress + 5);
        setMade((last) => last + 1);
        setProgress(null);
      },
      progress === 0 ? 900 : 160,
    );
    return () => clearTimeout(timer);
  }, [progress]);

  return (
    <GeneratedImage
      status={progress === null ? "done" : progress === 0 ? "pending" : "running"}
      progress={progress}
      src={versions[made % versions.length]}
      ratio={4 / 3}
      alt="A paper boat on a still lake, with the sun low over the hills"
      prompt="paper boat, mountain lake, first light"
    >
      <GeneratedImageActions fileName="paper-boat" onRegenerate={() => setProgress(0)} />
    </GeneratedImage>
  );
}
