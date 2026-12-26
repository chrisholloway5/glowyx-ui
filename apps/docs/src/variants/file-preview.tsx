"use client";

import { FilePreview, type FilePreviewProps } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type filePreview from "../content/items/file-preview.ts";

const drawing =
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><path fill="#c9d6f7" d="M0 0h640v400H0z"/><circle cx="470" cy="110" r="46" fill="#fdf3c8"/><path fill="#8ba0e0" d="M0 230l140-96 130 84 110-58 260 108v132H0z"/><path fill="#33478f" d="M0 276h640v124H0z"/></svg>';

/** Half a second of a sea without a wave. */
const film =
  "data:video/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwEAAAAAAAVrEU2bdLlNu4tTq4QVSalmU6yBbk27i1OrhBZUrmtTrIGTTbuLU6uEH0O2dVOsgdVNu4xTq4QcU7trU6yCBVnsrgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmoCrXsYMPQkBEiYRESOAATYCGQ2hyb21lV0GGQ2hyb21lFlSua72uu9eBAXPFhzE8OsbamgmDgQFV7oEBhoVWX1ZQOOCesIIBQLqBtFPAgQFVsJBVsYEBVbmBAlW6gQ1Vu4EBH0O2dQEAAAAAAAR454EAoEGjoUEOgQAAANAVAJ0BKkABtAAKhwiFhYiZhIg4AiJLeWIVwBjviPyfxZYqMtmQisK1+WJASAkBICQEgJASAkBICMOJJ4oIs9TqB5LAYVr8sSAj8LOwsILeXe/vDmsK19ztTs0jN7UKisK1+WJALnHV1Nke1sQRLUtq5XCYZf61vK4TBUq7gHf1WLYgHiRT6rFsQDxIp9bkKPhswVWSI6GQyhgRHLCKwrX5YkBIC72MtmQisK1+WLvYy2ZCKwrX44D+TMYTdh3aghTq08OX0mKOCno3smvojPUgHYuSuGF7WOhNqX7Aq9p1HZctS3A8+q0CNlPhOtghcEIKgOAvtlwlpY+qvqGj7e1nNfZLwuvKxkgAdaFAjqZAi+6BAaVAhfAOAJ0BKkABtAAKhwiFhYiZhIg4AgAGFgT3BoFkn2vbmyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eyc4eycuAP7rrgCgQLmhQJCBAMgAEQ4AKhHAABiVkv/gCFBq/EAGld6RflJaDvSL8pLQd6Rfko24z7/yktD2bV8u/jHKzEOM+on+ktCQVZ47uzkNBJQ0EqcAR+dLAvDYCX62wEv1tgJfrbAS/W2DnSUcrLQd6RflJaDvSL8pLQd6RflJaDu8AP6mYwm7Du1JRSAKqbUhhXI/Ko6tIvuXMEB1oaCmnu6BAaWZsQIAKhHAABgAGFgv9AAIgAQzX61yT5WAAPuBAKBArqFAhYEBjwAxDQAqEcAAGGsdAbr6HzgBeXJiOTjvHHHeOOO8ccopaxEoxHJyiluV3o7xx00Eimgk3k48KsQimWknmUJEwGs+wfsyyhImA1mvAAAAAAAAAAAAAAAAAkd4447xxx3jjjvHHHeOOO8ccd444AD+pmMJuw7tStJbraeK1Os3JnvVoAB1oaCmnu6BAaWZsQIAKhHAABgAGFgv9AAIgAQzX61yT5WAAPuByKBAraFAg4ECWADRDAAqEcAAGAAafsf0ABUyc46OjxJx0eJOOjxKBxtApyd46swGAVcSTjpB87njw46PE5IUnWeT7Nv1xm364zb9cZt+uM2QAAAAAAAAAAAAAAAAAJJ3jo6PEnHR4k46PEnHR4k46PEnGwD+pmMJuw7td1SheXuferkKZTAlf7agdaGgpp7ugQGlmbECACoRwAAYABhYL/QACIAEM1+tck+VgAD7ggGPoECvoUCFgQMjADENACoRwAAYABp+x/QAFTJzjo6PEnHR4k46PEoHG0CnJ3jqzAYBVxJOOkHzsFm46Oj2cjnZTKgiynbjNv1xm364zb9eLjfXgAAAAAAAAAAAAAOVAASTvHR3+446PEoNJzjo6PbcfHjjjv9mAP6mYwm7Du13PrlHKpLCMuV6uQpcgHWhoKae7oEBpZmxAgAqEcAAGAAYWC/0AAiABDNfrXJPlYAA+4ICWBxTu2uNu4uzgQC3hveBAfGB1Q==";

const files = {
  image: {
    name: "The bay.svg",
    url: `data:image/svg+xml,${encodeURIComponent(drawing)}`,
    size: 2_400_000,
  },
  video: { name: "The bay.webm", url: film, size: 18_600_000 },
  audio: {
    name: "The bay.wav",
    url: "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==",
    size: 3_100_000,
  },
  pdf: { name: "Lease 2026.pdf", url: "data:application/pdf,%25PDF-1.4", size: 248_000 },
  text: new File(
    [
      "Tides for the week\n\nMonday     06:12  18:40\nTuesday    07:01  19:25\nWednesday  07:48  20:09\n",
    ],
    "tides.txt",
    { type: "text/plain" },
  ),
  other: { name: "Drawings.zip", url: "#drawings", size: 9_800_000 },
} satisfies Record<string, FilePreviewProps["file"]>;

export default function FilePreviewVariant({
  kind,
  head,
  state,
}: CombinationOf<typeof filePreview>) {
  const file =
    state === "loading"
      ? { name: "The bay.jpg" }
      : state === "error"
        ? { name: "The bay.heic", url: "data:image/heic;base64,AAAA", size: 2_400_000 }
        : files[kind];
  return (
    <FilePreview file={file} head={head} height={220} locale="en-US" className="w-80 max-w-full" />
  );
}
