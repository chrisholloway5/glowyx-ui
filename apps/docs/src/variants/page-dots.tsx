import { PageDots } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type pageDots from "../content/items/page-dots.ts";

export default function PageDotsVariant(look: CombinationOf<typeof pageDots>) {
  const dots = <PageDots {...look} count={5} value={1} />;
  return (
    <div
      className={`flex w-40 items-center justify-center rounded-lg p-2 ${
        look.orientation === "vertical" ? "h-40" : ""
      } ${look.tone === "on-image" ? "bg-linear-to-br from-black via-[oklch(0.6_0.12_250)] to-white" : ""}`}
    >
      {dots}
    </div>
  );
}
