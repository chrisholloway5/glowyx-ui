import { Figure, FigureCaption, FigureCredit, Image } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/loom.jpg". */
const loom = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><path fill="#efe4d6" d="M0 0h900v600H0z"/><path fill="#dccab4" d="M0 470h900v130H0z"/><path fill="#8a5a3b" d="M170 90h34v430h-34zM696 90h34v430h-34zM150 90h600v30H150zM150 380h600v26H150z"/><g stroke="#fbf6ee" stroke-width="5"><path d="M230 120v270M254 120v270M278 120v270M302 120v270M326 120v270M350 120v270M374 120v270M398 120v270M422 120v270M446 120v270M470 120v270M494 120v270M518 120v270M542 120v270M566 120v270M590 120v270M614 120v270M638 120v270M662 120v270"/></g><path fill="#c4553d" d="M222 330h448v50H222z"/><path fill="#33507f" d="M222 296h448v34H222z"/><path fill="#e3a94f" d="M222 276h448v20H222z"/><path fill="#5b3a26" d="M300 240h150l24 12-24 12H300l-24-12z"/></svg>',
)}`;

export default function FigureBeside() {
  return (
    <div className="@container flex w-full max-w-3xl flex-col items-center">
      {/* The article says how wide its figures may be: at most as wide as the box around it. */}
      <article className="flex max-w-prose flex-col gap-6 leading-relaxed [--glowyx-figure-full:100cqw] [--glowyx-figure-wide:min(100cqw,44rem)]">
        <p>
          A loom holds two sets of threads. The warp is stretched from top to bottom and never
          moves. The weft goes across it, over one thread and under the next, and back again.
        </p>
        <Figure caption="beside" width="wide">
          <Image
            src={loom}
            alt="A wooden loom with white threads and three woven bands: yellow, blue and red"
            ratio={3 / 2}
          />
          <FigureCaption>
            Three bands in an evening. The shuttle, in dark wood, carries the weft.
            <FigureCredit>Drawing: the author</FigureCredit>
          </FigureCaption>
        </Figure>
        <p>
          Pull the weft too tight and the edges draw in. Lay it in a shallow arc instead, and beat
          it down when the arc is flat.
        </p>
      </article>
    </div>
  );
}
