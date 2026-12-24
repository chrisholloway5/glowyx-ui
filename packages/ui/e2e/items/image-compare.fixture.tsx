// Two sides, blue and red, each with a link, in a place whose width the test chooses. The page is high
// enough to scroll.
import {
  Image,
  ImageCompare,
  ImageCompareAfter,
  ImageCompareBefore,
  type ImageCompareProps,
} from "glowyx-ui";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

const paint = (color: string, width: number, height: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><path fill="${color}" d="M0 0h${width}v${height}H0z"/></svg>`,
  )}`;

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
const root = createRoot(document.getElementById("root")!);
flushSync(() => root.render(<p>Nothing to compare yet</p>));

Object.assign(window, {
  showCompare: (props: ImageCompareProps = {}, width = 600) =>
    root.render(
      <div style={{ width, height: 3000 }}>
        <ImageCompare {...props}>
          <ImageCompareBefore>
            <Image src={paint("#00f", 400, 200)} alt="Blue" width={400} height={200} />
            <a href="#blue" style={{ position: "absolute", left: 40, top: 20, color: "white" }}>
              Blue link
            </a>
          </ImageCompareBefore>
          <ImageCompareAfter>
            <Image src={paint("#f00", 300, 300)} alt="Red" width={300} height={300} />
            <a href="#red" style={{ position: "absolute", left: 40, top: 60, color: "white" }}>
              Red link
            </a>
          </ImageCompareAfter>
        </ImageCompare>
      </div>,
    ),
});
