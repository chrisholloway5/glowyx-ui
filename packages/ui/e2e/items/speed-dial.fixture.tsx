import {
  Banner,
  BannerClose,
  BannerContent,
  DirectionProvider,
  FloatingButton,
  SpeedDial,
  SpeedDialContent,
  type SpeedDialContentProps,
  SpeedDialItem,
  SpeedDialTrigger,
  type SpeedDialTriggerProps,
} from "glowyx-ui";
import { useState } from "react";

const square = <svg aria-hidden="true" viewBox="0 0 24 24" />;

function Dial({
  trigger,
  content,
  onChoose,
}: {
  trigger?: SpeedDialTriggerProps;
  content?: SpeedDialContentProps;
  onChoose?: () => void;
}) {
  return (
    <SpeedDial>
      <SpeedDialTrigger aria-label="Create" {...trigger} />
      <SpeedDialContent {...content}>
        <SpeedDialItem icon={square} onClick={onChoose}>
          Document
        </SpeedDialItem>
        <SpeedDialItem icon={square} onClick={onChoose}>
          Folder
        </SpeedDialItem>
        <SpeedDialItem icon={square} onClick={onChoose}>
          Upload
        </SpeedDialItem>
      </SpeedDialContent>
    </SpeedDial>
  );
}

/** Over a page that is one large button. */
export function OverAPage() {
  const [below, setBelow] = useState(0);
  const [chosen, setChosen] = useState(0);
  return (
    <main>
      <Dial onChoose={() => setChosen(chosen + 1)} />
      <output>{`below ${below}, chosen ${chosen}`}</output>
      <button
        type="button"
        style={{ display: "block", width: "100%", height: 2000 }}
        onClick={() => setBelow(below + 1)}
      >
        Below
      </button>
    </main>
  );
}

export function AboveABanner() {
  return (
    <main>
      <Dial />
      <FloatingButton aria-label="At the top" position="top-start" />
      <Banner position="bottom" label="Notice">
        <BannerContent>We close at noon.</BannerContent>
        <BannerClose />
      </Banner>
    </main>
  );
}

export function RightToLeft() {
  return (
    <DirectionProvider direction="rtl">
      <Dial trigger={{ size: "lg" }} />
    </DirectionProvider>
  );
}

export function LongNames() {
  return (
    <SpeedDial defaultOpen>
      <SpeedDialTrigger aria-label="Create" />
      <SpeedDialContent>
        <SpeedDialItem icon={square}>Donaudampfschifffahrtsgesellschaftskapitän</SpeedDialItem>
        <SpeedDialItem icon={square}>Ordner</SpeedDialItem>
      </SpeedDialContent>
    </SpeedDial>
  );
}

export function Hides() {
  return (
    <main>
      <button type="button">First</button>
      <Dial trigger={{ hideOnScroll: true }} content={{ labels: "tooltip" }} />
      <div style={{ height: 4000 }} />
    </main>
  );
}
