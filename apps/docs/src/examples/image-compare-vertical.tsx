import { Image, ImageCompare, ImageCompareAfter, ImageCompareBefore } from "glowyx-ui";

// Drawn here so that nothing has to be loaded.
const draw = (water: string, wet: string, shore: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><path fill="#e8d3a6" d="M0 0h800v800H0z"/><path fill="#6f9a63" d="M0 0h800v150q-150 60-330 20T0 220z"/><path fill="#568250" d="M60 40h70v60H60zM210 70h90v50h-90zM520 40h110v70H520z"/><path fill="none" stroke="#fff" stroke-width="10" stroke-dasharray="28 18" d="M0 262q240-70 420-40t380-30"/><path fill="${wet}" d="M0 ${shore} V800 H0z"/><path fill="${water}" transform="translate(0 46)" d="M0 ${shore} V800 H0z"/><path fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="7" transform="translate(0 64)" d="M0 ${shore}"/><path fill="#8d8f96" d="M360 330h34v150h-34z"/><path fill="#b8574a" d="M342 300h70v44h-70z"/></svg>`,
  )}`;

const low = draw("#4f97b8", "#cbb283", "600q190-60 400-20t400-40");
const high = draw("#3a82a6", "#c2a878", "410q190-50 400-10t400-50");

export default function ImageCompareVertical() {
  return (
    <ImageCompare
      orientation="vertical"
      beforeLabel="Low tide, 09:10"
      afterLabel="High tide, 15:25"
      label="Compare the shore at low and high tide"
      className="max-w-sm"
    >
      <ImageCompareBefore>
        <Image src={low} alt="A wide beach, with the marker post on dry sand" ratio="square" />
      </ImageCompareBefore>
      <ImageCompareAfter>
        <Image src={high} alt="The same beach, with water around the post" ratio="square" />
      </ImageCompareAfter>
    </ImageCompare>
  );
}
