import { ProgressMarker, ProgressSection, ProgressSections } from "glowyx-ui";

/** The second words are longer than their section, and the last ones have next to no room. */
const parts = [
  { value: 60, label: "Photos", words: "Photographs" },
  { value: 12, label: "Films", words: "Films and series" },
  { value: 0.1, label: "Notes", words: "Notes" },
  { value: 0, label: "Music", words: "Music" },
];

const Bar = ({ max, dir }: { max: number; dir?: "rtl" }) => (
  <div dir={dir} style={{ width: 300, padding: 20, font: "16px/1.5 sans-serif" }}>
    <ProgressSections label="Storage" size="lg" max={max}>
      {parts.map(({ value, label, words }) => (
        <ProgressSection key={label} value={value} label={label}>
          {words}
        </ProgressSection>
      ))}
      <ProgressMarker value={50} label="Half" />
    </ProgressSections>
  </div>
);

export const Room = () => <Bar max={100} />;
export const TooMuch = () => <Bar max={50} />;
export const RightToLeft = () => <Bar max={100} dir="rtl" />;
