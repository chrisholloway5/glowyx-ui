import {
  BentoGrid,
  BentoTile,
  BentoTileMedia,
  BentoTileText,
  ProgressRing,
  SamplePicture,
  Sparkline,
} from "glowyx-ui";

const may = [9, 14, 11, 19, 22, 17, 25, 21, 28, 24, 31, 27, 30];
const year = [4, 7, 15, 21, 26, 28, 29, 25, 19, 11, 5, 3];

export default function BentoGridMedia() {
  return (
    <BentoGrid>
      <BentoTile size="wide" variant="glow">
        <BentoTileMedia placement="side">
          <SamplePicture scene="facade" seed={3} label="" />
        </BentoTileMedia>
        <BentoTileText
          title="Sixteen panels, one roof"
          description="Enough for a terraced house and the car in front of it."
        />
      </BentoTile>
      <BentoTile>
        <BentoTileMedia placement="bottom">
          <Sparkline data={may} area mark="none" className="h-20 w-full" />
        </BentoTileMedia>
        <BentoTileText title="31 kWh" description="On the best day of May" />
      </BentoTile>
      <BentoTile size="tall">
        <BentoTileMedia placement="behind">
          <SamplePicture scene="workshop" focus="end" label="" />
        </BentoTileMedia>
        <BentoTileText
          title="Up in two days"
          description="And the scaffold is gone on the third."
        />
      </BentoTile>
      <BentoTile>
        <BentoTileMedia className="items-center pt-6">
          <ProgressRing
            label="Power from the roof"
            rings={[{ id: "roof", label: "From the roof", value: 72, goal: 100, unit: "%" }]}
            legend="none"
            locale="en-GB"
          />
        </BentoTileMedia>
        <BentoTileText
          title="From the roof"
          description="Of all the power in a year"
          align="center"
        />
      </BentoTile>
      <BentoTile size="wide" variant="muted">
        <BentoTileMedia className="px-6 pt-6">
          <Sparkline data={year} variant="bar" mark="extremes" className="h-24 w-full" />
        </BentoTileMedia>
        <BentoTileText
          title="Ten good months"
          description="In December and January the grid helps out."
        />
      </BentoTile>
    </BentoGrid>
  );
}
