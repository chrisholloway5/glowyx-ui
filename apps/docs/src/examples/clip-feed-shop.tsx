"use client";

import {
  Button,
  ClipFeed,
  ClipFeedActions,
  ClipFeedItem,
  LikeButton,
  useObjectUrl,
} from "glowyx-ui";
import { useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours is a file: poster="/fog.jpg". */
const draw = (from: string, to: string, shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280" viewBox="0 0 360 640"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><path fill="url(#a)" d="M0 0h360v640H0z"/>${shapes}</svg>`,
  )}`;

const clips = [
  {
    id: "bread",
    title: "Out of the oven at six",
    product: "Harbour loaf, 800 g",
    price: "£4.20",
    poster: draw(
      "#f0c98d",
      "#d58a52",
      '<path fill="#8c4c2b" d="M0 430h360v210H0z"/><path fill="#a9623a" d="M0 430h360v16H0z"/><path fill="#5b2f1a" opacity=".35" d="M52 452q130 34 262 0v14q-130 30-262 0z"/><path fill="#b8662c" d="M50 440q-22-122 130-126t130 126q-130 34-260 0z"/><path fill="#d98a3f" d="M66 420q-8-90 114-92t114 92q-114 22-228 0z"/><g fill="none" stroke="#fbe6bd" stroke-width="11" stroke-linecap="round"><path d="M112 352q10 26 2 56M158 338q10 32 2 74M204 338q10 32 2 74M250 352q8 26 0 56"/></g><g fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".55"><path d="M136 282q-18-26 0-52t0-52M188 270q-18-26 0-52t0-52M238 282q-18-26 0-52t0-52"/></g>',
    ),
  },
  {
    id: "rope",
    title: "One rope, four strands, thirty metres",
    product: "Mooring rope, 30 m",
    price: "£38.00",
    poster: draw(
      "#8a5f3f",
      "#6a4329",
      '<path stroke="#4f301c" stroke-width="3" d="M0 96h360M0 212h360M0 328h360M0 444h360M0 560h360"/><g fill="none" stroke-linecap="round"><g stroke="#3a2413" stroke-width="30" opacity=".35"><circle cx="186" cy="306" r="112"/></g><g stroke="#e9d3a4" stroke-width="23"><circle cx="180" cy="294" r="112"/><circle cx="180" cy="294" r="84"/><circle cx="180" cy="294" r="56"/><circle cx="180" cy="294" r="28"/><path d="M292 296q6 130-80 180t-250 52"/></g><g stroke="#b7955c" stroke-width="3" stroke-dasharray="3 15"><circle cx="180" cy="294" r="112"/><circle cx="180" cy="294" r="84"/><circle cx="180" cy="294" r="56"/><circle cx="180" cy="294" r="28"/><path d="M292 296q6 130-80 180t-250 52"/></g></g><circle cx="180" cy="294" r="14" fill="#e9d3a4"/>',
    ),
  },
];

/** Twelve seconds of a quiet shop under still pictures, made here so that nothing has to be loaded. Yours are films: src="/fog.mp4". */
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

export default function ClipFeedShop() {
  const [sound] = useState(makeSound);
  const src = useObjectUrl(sound);
  const [basket, setBasket] = useState<readonly string[]>([]);

  return (
    <ClipFeed label="Goods from the quay" actions="beside" className="h-[40rem]">
      {clips.map(({ id, title, product, price, poster }) => {
        const isIn = basket.includes(id);
        return (
          <ClipFeedItem key={id} value={id} label={title} src={src} poster={poster}>
            <p className="mb-3">{title}</p>
            <div className="flex items-center gap-3 rounded-lg bg-background p-2 ps-3 text-foreground">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{product}</p>
                <p className="text-muted-foreground tabular-nums">{price}</p>
              </div>
              <Button
                size="sm"
                aria-label={isIn ? `In the basket: ${product}` : `Add ${product}`}
                onClick={() =>
                  setBasket(isIn ? basket.filter((one) => one !== id) : [...basket, id])
                }
              >
                {isIn ? "In the basket" : "Add"}
              </Button>
            </div>
            <ClipFeedActions>
              <LikeButton size="lg" icon="bookmark" label="Keep for later" />
            </ClipFeedActions>
          </ClipFeedItem>
        );
      })}
    </ClipFeed>
  );
}
