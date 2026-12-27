import { BentoGrid, BentoTile, BentoTileMedia, BentoTileText, SamplePicture } from "glowyx-ui";
import { CalendarCheckIcon, CloudSunIcon, LifeBuoyIcon, WrenchIcon } from "lucide-react";

export default function BentoGridBasic() {
  return (
    <BentoGrid>
      <BentoTile size="lg">
        <BentoTileMedia>
          <SamplePicture scene="harbour" label="" />
        </BentoTileMedia>
        <BentoTileText
          size="md"
          title="The whole harbour in one list"
          description="Which boats are out, which are due back, and which one needs a new rope."
        />
      </BentoTile>
      <BentoTile>
        <BentoTileText
          icon={<CalendarCheckIcon />}
          title="Booked in a minute"
          description="By phone, or from the quay."
        />
      </BentoTile>
      <BentoTile>
        <BentoTileText
          icon={<CloudSunIcon />}
          title="Weather on the day"
          description="Wind and tide next to every trip."
        />
      </BentoTile>
      <BentoTile>
        <BentoTileText
          icon={<LifeBuoyIcon />}
          title="Nobody forgotten"
          description="A life jacket for each name."
        />
      </BentoTile>
      <BentoTile>
        <BentoTileText
          icon={<WrenchIcon />}
          title="Repairs in order"
          description="Noted when a boat comes in."
        />
      </BentoTile>
    </BentoGrid>
  );
}
