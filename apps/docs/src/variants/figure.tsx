import { Figure, FigureCaption, Image } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type figure from "../content/items/figure.ts";

const hills = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300"><path fill="#cfe0f7" d="M0 0h600v300H0z"/><circle cx="450" cy="80" r="30" fill="#fff4d6"/><path fill="#7f9fce" d="M0 220l140-110 120 90 130-120 210 140v80H0z"/><path fill="#3f5f94" d="M0 260c200-50 400-40 600-10v50H0z"/></svg>',
)}`;

/** A page with a column of text in it, so that it shows how far a figure reaches out. */
export default function FigureVariant(props: CombinationOf<typeof figure>) {
  return (
    <div className="@container w-[50rem] max-w-full rounded-lg border border-border border-dashed">
      <div className="mx-auto flex w-[62%] flex-col gap-3 py-4 [--glowyx-figure-full:100cqw] [--glowyx-figure-wide:86cqw]">
        <span className="h-1.5 rounded-full bg-muted" />
        <Figure {...props}>
          <Image
            src={hills}
            alt="Hills at noon"
            ratio={3}
            className={props.caption === "below" && props.align !== "start" ? "w-3/4" : undefined}
          />
          <FigureCaption>Hills at noon</FigureCaption>
        </Figure>
        <span className="h-1.5 rounded-full bg-muted" />
      </div>
    </div>
  );
}
