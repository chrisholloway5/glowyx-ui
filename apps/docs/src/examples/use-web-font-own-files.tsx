"use client";

import { useWebFont, type WebFontSource } from "glowyx-ui";

// In your app these are files: ({ weight }) => `/fonts/harbour-${weight}.woff2`
const source: WebFontSource = ({ weight }) =>
  weight === 700
    ? 'local("Georgia Bold"), local("Liberation Serif Bold"), local("Noto Serif Bold"), local("Noto Serif")'
    : 'local("Georgia"), local("Liberation Serif"), local("Noto Serif")';

export default function UseWebFontOwnFiles() {
  // Both weights are asked for once, however many cards there are on the page.
  const { fontFamily } = useWebFont("Harbour", {
    source,
    weights: [400, 700],
    fallback: "Georgia, serif",
  });

  return (
    <article className="w-full max-w-sm rounded-xl border p-5" style={{ fontFamily }}>
      <h3 className="font-bold text-2xl">The night ferry</h3>
      <p className="mt-2">
        It leaves at eleven and is in the harbour before breakfast. Cabins have a window from the
        third deck up.
      </p>
    </article>
  );
}
