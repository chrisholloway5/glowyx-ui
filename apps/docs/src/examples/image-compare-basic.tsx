import { Image, ImageCompare, ImageCompareAfter, ImageCompareBefore } from "glowyx-ui";

// Drawn here so that nothing has to be loaded. Yours are two photos from the same place.
const draw = (wall: string, floor: string, things: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600"><path fill="${wall}" d="M0 0h960v430H0z"/><path fill="${floor}" d="M0 430h960v170H0z"/><path stroke="#000" stroke-opacity=".12" stroke-width="3" d="M0 470h960M0 520h960M150 430L60 600M330 430l-60 170M510 430l-10 170M690 430l50 170M860 430l100 160"/><path fill="#cfe3f5" d="M90 90h230v230H90z"/><path fill="#a9c7a0" d="M90 260l70-46 60 36 50-26 50 32v64H90z"/>${things}</svg>`,
  )}`;

const before = draw(
  "#c9c3b8",
  "#9b8b78",
  '<path fill="none" stroke="#8b8173" stroke-width="14" d="M90 90h230v230H90zM205 90v230"/><path fill="none" stroke="#8b8173" stroke-width="4" d="M560 0l-24 70 30 46-18 60M790 430l12-60-22-30"/><path fill="#b3ab9c" d="M600 210l110-30 60 60-30 90-120 10-50-60z"/><path fill="#a37c55" d="M430 400l330-26 4 26-330 26z"/><path fill="#d8d2c6" d="M640 470h90v70h-90z"/><path fill="#8d9aa8" d="M648 452h74v22h-74z"/>',
);
const after = draw(
  "#e9ddf5",
  "#c79a6b",
  '<path fill="none" stroke="#fff" stroke-width="14" d="M90 90h230v230H90zM205 90v230"/><path fill="#5b4bc4" d="M430 290q0-30 30-30h330q30 0 30 30v90H430z"/><path fill="#6d5cd8" d="M390 340q0-24 26-24t26 24v36h366v-36q0-24 26-24t26 24v110H390z"/><path fill="#3a2f86" d="M412 450h20v26h-20zM818 450h20v26h-20z"/><path fill="#f4b860" d="M470 300h86v70h-86z"/><path fill="#fff" d="M520 90h110v130H520zM660 110h90v90h-90z"/><path fill="#ef8f6b" d="M536 170l40-34 38 34v34h-78z"/><circle cx="705" cy="155" r="26" fill="#7cb5a0"/><path fill="#f1e9dc" d="M330 500l70-34h440l50 34-60 50H390z"/><path fill="#3f7d5c" d="M890 250q40 50 6 130-46-70-6-130zM850 300q50 20 46 90-50-20-46-90zM938 290q8 70-36 100-8-70 36-100z"/><path fill="#d0694a" d="M862 384h72l-12 84h-48z"/>',
);

export default function ImageCompareBasic() {
  return (
    <ImageCompare label="Compare the room before and after" className="max-w-xl">
      <ImageCompareBefore>
        <Image src={before} alt="An empty room with cracked grey walls" width={960} height={600} />
      </ImageCompareBefore>
      <ImageCompareAfter>
        <Image
          src={after}
          alt="The same room in pale violet, with a sofa, a rug and a plant"
          width={960}
          height={600}
        />
      </ImageCompareAfter>
    </ImageCompare>
  );
}
