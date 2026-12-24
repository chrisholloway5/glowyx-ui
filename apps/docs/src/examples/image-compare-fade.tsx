import { Image, ImageCompare, ImageCompareAfter, ImageCompareBefore } from "glowyx-ui";

// Drawn here so that nothing has to be loaded.
const leaf =
  "M480 60c170 70 250 190 230 330-14 96-110 160-222 160S270 480 262 392C250 250 320 120 480 60z";
const draw = (background: string, blade: string, veins: string, more: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600"><path fill="${background}" d="M0 0h960v600H0z"/><path fill="${blade}" d="${leaf}"/><path fill="none" stroke="${veins}" stroke-width="7" stroke-linecap="round" d="M482 90v490M482 210l110-70M482 210l-96-60M482 310l170-90M482 310l-160-84M482 420l200-90M482 420l-190-84M482 500l130-60M482 500l-120-60"/>${more}</svg>`,
  )}`;

const photo = draw("#eef1ea", "#5f9e57", "#d5e8c8", "");
const infrared = draw(
  "#14122b",
  "#d9486b",
  "#ffd9a0",
  '<g fill="#3a2f86"><circle cx="390" cy="250" r="34"/><circle cx="420" cy="300" r="20"/><circle cx="600" cy="400" r="42"/><circle cx="560" cy="450" r="18"/></g>',
);

export default function ImageCompareFade() {
  return (
    <ImageCompare
      mode="fade"
      beforeLabel="To the eye"
      afterLabel="Infrared"
      label="Fade between the two scans of the leaf"
      className="max-w-xl"
    >
      <ImageCompareBefore>
        <Image src={photo} alt="A green leaf that looks healthy" width={960} height={600} />
      </ImageCompareBefore>
      <ImageCompareAfter>
        <Image
          src={infrared}
          alt="The same leaf in infrared, with four dark spots that lack water"
          width={960}
          height={600}
        />
      </ImageCompareAfter>
    </ImageCompare>
  );
}
