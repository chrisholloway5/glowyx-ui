import { Image } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are two files, exported from the same drawing. */
const plan = (paper: string, line: string, words: string, box: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="300" font-family="system-ui,sans-serif" font-size="24" text-anchor="middle"><path fill="${paper}" d="M0 0h720v300H0z"/><g fill="none" stroke="${line}" stroke-width="3"><path d="M210 150h70M440 150h70"/><path d="M270 141l12 9-12 9M500 141l12 9-12 9"/></g><g fill="${box}"><rect x="50" y="105" width="160" height="90" rx="16"/><rect x="284" y="105" width="156" height="90" rx="16"/><rect x="514" y="105" width="156" height="90" rx="16"/></g><g fill="${words}"><text x="130" y="158">Order</text><text x="362" y="158">Packing</text><text x="592" y="158">Delivery</text></g></svg>`,
  )}`;

export default function ImageDarkMode() {
  return (
    <Image
      src={plan("#f5f7fc", "#5b6b92", "#1c2540", "#d9e1f6")}
      darkSrc={plan("#171b29", "#93a2cc", "#eef1fb", "#2f3a5e")}
      alt="An order goes to packing, and from there to delivery"
      ratio={720 / 300}
      className="max-w-xl"
    />
  );
}
