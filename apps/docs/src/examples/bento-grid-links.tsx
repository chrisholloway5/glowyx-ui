import {
  BentoGrid,
  BentoTile,
  BentoTileMedia,
  BentoTileText,
  Button,
  SamplePicture,
} from "glowyx-ui";
import { CalendarPlusIcon, MoonIcon, PianoIcon } from "lucide-react";

export default function BentoGridLinks() {
  return (
    <BentoGrid columns={{ base: 1, sm: 2, lg: 3 }} render={<ul />}>
      <BentoTile size="wide" href="#concert">
        <BentoTileMedia placement="side">
          <SamplePicture scene="stage" label="" />
        </BentoTileMedia>
        <BentoTileText title="The summer concert" description="Twelve pupils, one grand piano.">
          <Button variant="outline" size="sm" className="mt-2 self-start">
            <CalendarPlusIcon aria-hidden="true" />
            Save the date
          </Button>
        </BentoTileText>
      </BentoTile>
      <BentoTile href="#children" variant="glow">
        <BentoTileText
          icon={<PianoIcon />}
          title="Children from six"
          description="Half an hour a week, and a piano at home for the first year."
        />
      </BentoTile>
      <BentoTile href="#evenings">
        <BentoTileText
          icon={<MoonIcon />}
          title="Evenings for grown-ups"
          description="For those who stopped at twelve and never quite forgot."
        />
      </BentoTile>
      <BentoTile size="wide" href="#first-lesson" variant="primary">
        <BentoTileText
          size="lg"
          title="The first lesson is free"
          description="Come as you are. The piano is there."
        />
      </BentoTile>
    </BentoGrid>
  );
}
