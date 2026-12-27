import {
  BentoGrid,
  BentoTile,
  BentoTileMedia,
  BentoTileText,
  buttonVariants,
  SamplePicture,
} from "glowyx-ui";
import { MapPinIcon, SoupIcon } from "lucide-react";

export default function BentoGridLayout() {
  return (
    <BentoGrid
      layout={{
        base: ["room  room", "soup  way", "table table", "hours hours"],
        lg: ["soup  room  room", "way   room  room", "table table hours"],
      }}
      rowHeight={36}
    >
      <BentoTile area="room">
        <BentoTileMedia placement="behind">
          <SamplePicture scene="table" label="" />
        </BentoTileMedia>
        <BentoTileText
          size="lg"
          title="The Copper Ladle"
          description="Soup, bread and a window seat."
        />
      </BentoTile>
      <BentoTile area="soup">
        <BentoTileText icon={<SoupIcon />} title="Today" description="Leek and potato, £6" />
      </BentoTile>
      <BentoTile area="way">
        <BentoTileText icon={<MapPinIcon />} title="4 Quay Lane" description="Behind the market" />
      </BentoTile>
      <BentoTile area="table" variant="primary">
        <BentoTileText
          title="Coming with more than four?"
          description="Then we lay the long table."
        >
          <a href="#table" className={buttonVariants({ size: "sm", className: "mt-2 self-start" })}>
            Ask for the long table
          </a>
        </BentoTileText>
      </BentoTile>
      <BentoTile area="hours" variant="muted">
        <BentoTileText title="Noon to nine" description="Closed on Mondays" />
      </BentoTile>
    </BentoGrid>
  );
}
