"use client";

import { Skeleton, useImageStatus } from "glowyx-ui";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is an address.
const harbour = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#1e1b4b"/><stop offset=".6" stop-color="#6d3b8f"/><stop offset="1" stop-color="#d97757"/></linearGradient></defs><rect width="640" height="400" fill="url(#s)"/><circle cx="470" cy="214" r="34" fill="#ffd9a0"/><path d="M0 230h640v170H0z" fill="#1b1a3f"/><path d="M96 236h120l-20 28H118zM150 120v110h-46zM158 140l52 90h-52z" fill="#0d0c24"/></svg>',
)}`;

export default function UseImageStatusBasic() {
  const { status, ...image } = useImageStatus(harbour);

  return (
    <article className="relative isolate flex aspect-16/10 w-full max-w-sm flex-col justify-end overflow-hidden rounded-xl bg-muted">
      {status === "loading" && <Skeleton className="absolute inset-0 -z-10 rounded-none" />}
      {/* biome-ignore lint/performance/noImgElement: a framework's image component takes the same props. */}
      <img
        {...image}
        src={harbour}
        alt="A sailing boat in the harbour at dusk"
        className="absolute inset-0 -z-10 size-full object-cover"
      />
      {/* Light words, and the shade they need, only once there is a picture behind them. */}
      <div
        className={`p-5 ${status === "loaded" ? "bg-linear-to-t from-black/70 via-black/50 to-transparent pt-12 text-white" : "text-foreground"}`}
      >
        <h3 className="font-semibold text-lg">Evenings on the water</h3>
        <p className="text-sm">From May to September, every day at seven</p>
      </div>
    </article>
  );
}
