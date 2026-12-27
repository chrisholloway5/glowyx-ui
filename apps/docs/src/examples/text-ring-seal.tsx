import { SamplePicture, TextRing } from "glowyx-ui";
import { Sailboat } from "lucide-react";

export default function TextRingSeal() {
  return (
    <figure className="relative w-full max-w-md pt-10 pe-8">
      <div className="aspect-[4/3] overflow-hidden rounded-xl">
        <SamplePicture scene="harbour" className="size-full" />
      </div>
      <TextRing
        text="Sailing since 1987"
        variant="card"
        spin="scroll"
        className="absolute end-0 top-0"
      >
        <Sailboat aria-hidden="true" />
      </TextRing>
    </figure>
  );
}
