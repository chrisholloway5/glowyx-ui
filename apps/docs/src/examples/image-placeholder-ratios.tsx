import { ImagePlaceholder } from "glowyx-ui";

export default function ImagePlaceholderRatios() {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <ImagePlaceholder ratio="wide" tone="brand">
        Wide, 21 to 9
      </ImagePlaceholder>
      <div className="grid grid-cols-3 items-start gap-3">
        <ImagePlaceholder ratio="square" size="sm" tone="outline">
          Square
        </ImagePlaceholder>
        <ImagePlaceholder ratio="portrait" size="sm" tone="outline">
          Portrait, 3 to 4
        </ImagePlaceholder>
        <ImagePlaceholder ratio="video" size="sm" tone="outline">
          Video, 16 to 9
        </ImagePlaceholder>
      </div>
    </div>
  );
}
